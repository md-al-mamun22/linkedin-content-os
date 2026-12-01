// BYOK (bring-your-own-key) AI calls, made directly from the browser to the
// provider's API using the user's own key. The key is stored only in
// localStorage on the user's machine and is sent only to the provider's own
// HTTPS endpoint — never to any server of ours, because there is no server.

const MODEL_DEFAULTS = {
  anthropic: "claude-sonnet-4-5-20250929",
  openai: "gpt-4o-mini"
};

// Only included when at least one story field is filled in — keeps the
// prompt clean for anyone who hasn't set this up yet.
function buildStoryBlock(profile) {
  const parts = [
    ["Where they were 3-5 years ago", profile.storyPast],
    ["Their turning point / rock bottom", profile.storyTurningPoint],
    ["What they changed", profile.storyChange],
    ["Where they are now (the transformation)", profile.storyNow],
    ["What they wish they'd known earlier (the lesson)", profile.storyLesson]
  ].filter(([, v]) => v && v.trim());
  if (!parts.length) return "";
  return `
## Personal story (use only when the angle genuinely fits — case studies,
## origin-story posts, or a personal pillar; never force it into every post)
${parts.map(([label, v]) => `- ${label}: ${v}`).join("\n")}
`;
}

function buildSystemPrompt(profile) {
  const pillars = (profile.pillars || []).map(p => `- ${p}`).join("\n");
  const framework = (BODY_FRAMEWORKS.find(f => f.id === profile.bodyFramework) || BODY_FRAMEWORKS[0]);
  return `You are a LinkedIn ghostwriter and content strategist.

## Positioning (SMPV)
- Core skill (the one thing they're known for): ${profile.coreSkill || "(not set)"}
- Target market (the one audience they serve): ${profile.targetMarket || "(not set)"}
- Problem solved for that market: ${profile.problemSolved || "(not set)"}
Every post should connect back to this triangle.

## Who you're writing for
- Niche / industry: ${profile.niche || "(not set)"}
- Audience / ICP (actual buyers): ${profile.audience || "(not set)"}
- Remember the IFP too: people who never buy but like/comment/share — their
  engagement is what gets a post shown more widely. Don't write only to the buyer.
- What they offer: ${profile.offers || "(not set)"}
- Brand voice: ${profile.voice || "conversational, honest, no hype"}

## Content pillars in rotation
${pillars || "(no pillars set yet)"}

## Hard rules for hooks (first 1-3 lines)
${HOOK_RULES.map(r => `- ${r}`).join("\n")}

## Body framework in use: ${framework.label}
${framework.rules.map(r => `- ${r}`).join("\n")}

## Writing like a person, not an AI (hard rules)
${ANTI_SLOP_RULES.map(r => `- ${r}`).join("\n")}

## LinkedIn-native formatting (how the feed actually treats a post)
${LINKEDIN_FORMATTING_RULES.map(r => `- ${r}`).join("\n")}
${buildStoryBlock(profile)}
## Critical honesty rule
Never invent a statistic, client result, number of clients, or story that
wasn't given to you in the idea/input. If a claim needs a real number you
don't have, write [ADD REAL NUMBER] instead of making one up.

Respond ONLY with the requested output, no preamble, no meta-commentary.`;
}

async function callAnthropic(apiKey, model, systemPrompt, userPrompt, maxTokens, signal) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    signal,
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true"
    },
    body: JSON.stringify({
      model: model || MODEL_DEFAULTS.anthropic,
      max_tokens: maxTokens || 1500,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }]
    })
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Anthropic API error (${res.status}): ${text}`);
  }
  const data = await res.json();
  const out = (data.content || []).map(block => block.text || "").join("\n").trim();
  if (!out) throw new Error("The AI returned an empty answer. Click generate again.");
  return out;
}

// baseUrl lets this also work against any OpenAI-compatible gateway
// (e.g. Token Harbor: https://tokenharbor.ai/v1) — not just OpenAI itself.
// Leave baseUrl empty to call OpenAI directly.
async function callOpenAI(apiKey, model, baseUrl, systemPrompt, userPrompt, maxTokens, signal) {
  const root = (baseUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
  const res = await fetch(`${root}/chat/completions`, {
    method: "POST",
    signal,
    headers: {
      "content-type": "application/json",
      "authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: model || MODEL_DEFAULTS.openai,
      max_tokens: maxTokens || 4000,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ]
    })
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API error (${res.status}): ${text}`);
  }
  const data = await res.json();
  const choice = data.choices?.[0] || {};
  const msg = choice.message || {};
  // Some models/gateways return the text as a list of parts instead of a string.
  let text = Array.isArray(msg.content)
    ? msg.content.map(part => (typeof part === "string" ? part : part.text || "")).join("")
    : (msg.content || "");
  text = String(text).trim();
  if (!text) {
    // "Thinking" models can spend the whole token budget on hidden reasoning and
    // return an empty answer. Say so, instead of silently showing nothing.
    const why = choice.finish_reason === "length"
      ? "the model ran out of tokens before it wrote the answer (it may be a reasoning model)"
      : "the model sent back no text";
    throw new Error(`The AI returned an empty answer: ${why}. Click generate again, or try a different model in Settings.`);
  }
  return text;
}

// ---- Stop button -----------------------------------------------------------
// Every AI call registers an AbortController here. While at least one call is
// running, a floating "Stop" bar is shown; clicking it cancels the request(s)
// immediately, so a wrong click (e.g. 4 weeks instead of 1) costs nothing more.
const AIJobs = {
  controllers: new Set(),
  bar: null,
  show() {
    if (typeof document === "undefined") return;
    if (!this.bar) {
      this.bar = document.createElement("div");
      this.bar.className = "ai-stop-bar";
      const label = document.createElement("span");
      label.textContent = "AI is working…";
      const btn = document.createElement("button");
      btn.className = "danger";
      btn.textContent = "■ Stop";
      btn.addEventListener("click", () => AIJobs.stopAll());
      this.bar.appendChild(label);
      this.bar.appendChild(btn);
      document.body.appendChild(this.bar);
    }
    this.bar.style.display = "flex";
  },
  hide() {
    if (this.bar && this.controllers.size === 0) this.bar.style.display = "none";
  },
  stopAll() {
    this.controllers.forEach(c => c.abort());
  }
};

// Text to show in an output box when a generation fails or was stopped.
function aiErrorText(err) {
  return err && err.aborted ? err.message : "Error: " + (err && err.message ? err.message : err);
}

// opts.maxTokens lets long outputs (a multi-week plan) ask for more room.
async function generateWithAI(userPrompt, opts = {}) {
  const settings = Store.getSettings();
  const profile = Store.getProfile() || {};
  if (!settings.apiKey) {
    throw new Error("No API key set. Add one in Settings first.");
  }
  const systemPrompt = buildSystemPrompt(profile);
  const controller = new AbortController();
  AIJobs.controllers.add(controller);
  AIJobs.show();
  // Don't wait forever: a gateway that never answers used to leave the screen
  // on "Generating..." with no way to tell what happened.
  const TIMEOUT_MS = 180000;
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, TIMEOUT_MS);
  try {
    if (settings.provider === "openai") {
      return await callOpenAI(settings.apiKey, settings.model, settings.baseUrl, systemPrompt, userPrompt, opts.maxTokens, controller.signal);
    }
    return await callAnthropic(settings.apiKey, settings.model, systemPrompt, userPrompt, opts.maxTokens, controller.signal);
  } catch (err) {
    if (timedOut) {
      throw new Error("No answer from the AI after 3 minutes. Nothing was saved. Click generate again, or pick a faster (non-thinking) model in Settings.");
    }
    if (err && err.name === "AbortError") {
      const stopped = new Error("Stopped. Nothing was generated or saved.");
      stopped.aborted = true;
      throw stopped;
    }
    throw err;
  } finally {
    clearTimeout(timer);
    AIJobs.controllers.delete(controller);
    AIJobs.hide();
  }
}

// Text block describing the GOAL of a post (growth / authority / meme / sales /
// personal). Empty when the idea has no type, so untyped ideas behave exactly
// as before.
function buildPostTypeBlock(typeId) {
  const t = postTypeById(typeId);
  if (!t) return "";
  return `
Post type: ${t.label}. Goal: ${t.goal}
Rules for this post type:
${t.rules.map(r => `- ${r}`).join("\n")}
`;
}

// Builds the exact instruction sent to the model for hook generation.
function buildHookPrompt(idea) {
  const patterns = HOOK_PATTERNS.map(p => `- ${p.label}: ${p.description} (e.g. "${p.example}")`).join("\n");
  return `Idea / raw note: "${idea.text}"
Pillar: ${idea.pillar || "(unspecified)"}
Source: ${idea.source || "(unspecified)"}
${buildPostTypeBlock(idea.postType)}
Write 4 different hook options (first 1-3 lines of a LinkedIn post) for this idea,
each using a DIFFERENT pattern from this list:
${patterns}

Format your answer as a numbered list: "1. [Pattern name] — hook text".`;
}

// Builds the instruction for the Hook Generator (rewrite-only): takes an
// EXISTING post's full text and rewrites ONLY its opening hook (first 1-3
// lines) in each of the chosen patterns, leaving the rest of the post's
// facts/content untouched. Different from buildHookPrompt above, which
// starts from a raw idea with no body yet.
function buildHookRewritePrompt(postText, patternIds) {
  const chosen = HOOK_PATTERNS.filter(p => patternIds.includes(p.id));
  const patterns = chosen.map(p => `- ${p.label}: ${p.description} (e.g. "${p.example}")`).join("\n");
  return `Here is an existing LinkedIn post (or a rough draft of one):
"""
${postText}
"""

Write ONE alternative opening hook (just the first 1-3 lines, not the whole post)
for EACH of these patterns, based on the same underlying content/facts above --
do not invent new facts, numbers, or claims that aren't already in the text:
${patterns}

Format your answer as one block per pattern, in this exact order:
[Pattern name]
<hook text>

(blank line between each pattern's block, no other commentary).`;
}

// Builds the instruction for bulk idea generation (the "content plan" feature).
// Keeps output to IDEAS + HOOKS only (not full drafts) so a year's worth of
// planning stays affordable and fast — full drafts are generated later,
// per-idea, in Hooks & Drafts.
function buildPlanPrompt(profile, count, postsPerUnit, unit) {
  const unitLabel = unit === "day" ? "Day" : "Week";
  const unitWord = unit === "day" ? "day" : "week";
  const pillars = (profile.pillars || []);
  const pillarList = pillars.length ? pillars.map(p => `- ${p}`).join("\n") : "- (no pillars set — invent 3-4 sensible ones from the niche)";
  return `Generate a ${count}-${unitWord} content plan, ${postsPerUnit} post ideas per ${unitWord}
(total ${count * postsPerUnit} ideas), for this account:

- Core skill: ${profile.coreSkill || profile.niche || "(not set)"}
- Target market: ${profile.targetMarket || profile.audience || "(not set)"}
- Problem solved: ${profile.problemSolved || "(not set)"}

Content pillars to rotate through (never repeat the same pillar two ideas in a row):
${pillarList}

For each idea give exactly:
- ${unitWord} number
- pillar (must be one of the pillars above)
- a one-sentence idea/angle (not a full post — just what it's about)
- a single suggested hook pattern name (from: Loss, POV, Before/After,
  Contrast/Bold claim, Number/Result, Confession, Mistake, Secret/overlooked,
  List promise)

These are PLANNING ideas, not finished posts — keep each idea to one line.
Do not invent fake client results, names, or statistics; keep ideas generic
enough that the user fills in their own real examples later.

Format strictly as one line per idea:
"${unitLabel} <n> | <pillar> | <idea sentence> | <hook pattern name>"
No other text before or after the list.`;
}

// Weekly-template plan: every week has 7 posts in a fixed order of post TYPES
// (e.g. Growth, Authority, Growth, Authority, Meme, Sales, Personal). The type
// of each slot is decided by the app, not by the model, so the rhythm can never
// drift. The model only picks the pillar, the idea and the hook pattern.
function buildTemplatePlanPrompt(profile, weeks, avoidIdeas = []) {
  const template = getWeeklyTemplate(profile);
  const pillars = (profile.pillars || []);
  const pillarList = pillars.length ? pillars.map(p => `- ${p}`).join("\n") : "- (no pillars set, invent 3-4 sensible ones from the niche)";
  const slots = template.map((id, i) => {
    const t = postTypeById(id);
    return `- Day ${i + 1}: ${t.label}. ${t.goal}`;
  }).join("\n");
  const avoidBlock = avoidIdeas.length
    ? `\nIdeas the user already has (do NOT repeat or closely reword any of these, pick different angles):\n${avoidIdeas.map(t => `- ${t}`).join("\n")}\n`
    : "";
  return `Generate a ${weeks}-week content plan with exactly 7 post ideas per week
(total ${weeks * 7} ideas), for this account:

- Core skill: ${profile.coreSkill || profile.niche || "(not set)"}
- Target market: ${profile.targetMarket || profile.audience || "(not set)"}
- Problem solved: ${profile.problemSolved || "(not set)"}
- What they offer: ${profile.offers || "(not set)"}

Each week follows this fixed order of post types (the type is fixed, do not change it):
${slots}

Content pillars to rotate through (do not use the same pillar for two ideas in a row):
${pillarList}

For each idea give exactly:
- week number and day number
- pillar (must be one of the pillars above)
- a one-sentence idea/angle that fits the post type of that day (not a full post)
- a single suggested hook pattern name (from: Loss, POV, Before/After,
  Contrast/Bold claim, Number/Result, Confession, Mistake, Secret/overlooked,
  List promise)

Rules for the ideas:
- Do not invent client results, names or statistics. Keep ideas generic enough
  that the user adds their own real examples later.
- A Personal idea must be a prompt for the user's own real moment (for example
  "the day I almost quit X"), never a made-up story.
- A Sales idea must point to the offer above, not to a made-up offer.

Variety rules (important, the plan must not feel repetitive):
- Every idea needs its own distinct angle. No two ideas in the plan may teach or
  tell the same thing, even in different words.
- Spread the ideas across many different sub-topics of the core skill and the
  problems the target market has. Do not circle around one or two topics.
- Do not reuse the same key phrase (for example the same two or three nouns) in
  more than three ideas across the whole plan.
- Hook patterns: do not use the same hook pattern for more than two ideas in a
  week.
- Sales ideas: each Sales idea must focus on a different part of the offer and
  use different wording for the call to action than the other Sales ideas.
${avoidBlock}
Format strictly as one line per idea:
"Week <n> | Day <d> | <pillar> | <idea sentence> | <hook pattern name>"
No other text before or after the list.`;
}

// One-click: idea in, full ready-to-paste post out (hook + body in a single
// call). This is the fast everyday path. The slower Hooks & Drafts flow
// (pick a hook yourself, then draft) still exists for when you want control.
function buildFullPostPrompt(idea) {
  const patterns = HOOK_PATTERNS.map(p => `- ${p.label}: ${p.description}`).join("\n");
  return `Idea / raw note: "${idea.text}"
Pillar: ${idea.pillar || "(unspecified)"}
Source: ${idea.source || "(unspecified)"}
${idea.suggestedHook ? `Suggested hook pattern for this idea: ${idea.suggestedHook} (use it unless a different pattern clearly fits better)` : ""}
${buildPostTypeBlock(idea.postType)}
Write ONE complete, ready-to-paste LinkedIn post for this idea, start to finish:
1. Pick whichever hook pattern fits this idea best from:
${patterns}
2. Write the hook (first 1-3 lines) using that pattern.
3. Write the full body that follows, using the body framework and rules you were given${idea.postType ? " and the post-type rules above" : ""}.
4. Then write the pinned follow-up comments.
${PINNED_COMMENT_RULES.map(r => `- ${r}`).join("\n")}

Output format, exactly three parts, nothing else:
Line 1: "HOOK_PATTERN: <pattern name>"
Then a blank line, then the complete post (hook + body together, ready to paste as-is).
Then a line "PINNED_COMMENTS:" followed by exactly three lines starting "1. ", "2. " and "3. ".`;
}

// Splits a full-post generation into { pattern, post, pinned }:
// - the "HOOK_PATTERN: X" line it starts with,
// - the post itself,
// - the pinned follow-up comments (empty array if the model left them out).
function splitFullPostResponse(raw) {
  let text = raw.trim();
  let pattern = "";
  const head = text.match(/^HOOK_PATTERN:\s*(.+?)\s*\n+([\s\S]*)$/i);
  if (head) {
    pattern = head[1].trim();
    text = head[2].trim();
  }
  let pinned = [];
  const cut = text.search(/\n\s*PINNED_COMMENTS:\s*\n/i);
  if (cut !== -1) {
    const tail = text.slice(cut).replace(/^\s*PINNED_COMMENTS:\s*/i, "");
    text = text.slice(0, cut).trim();
    pinned = tail
      .split(/\n(?=\s*[1-3][.)]\s)/)
      .map(c => c.replace(/^\s*[1-3][.)]\s*/, "").trim())
      .filter(Boolean)
      .slice(0, 3);
  }
  return { pattern, post: text, pinned };
}

// Builds the exact instruction sent to the model for full draft generation.
function buildDraftPrompt(idea, chosenHook) {
  return `Idea / raw note: "${idea.text}"
Pillar: ${idea.pillar || "(unspecified)"}
Chosen hook to open the post with: "${chosenHook}"
${buildPostTypeBlock(idea.postType)}
Write the full LinkedIn post body that follows this hook. Follow the body
rules exactly (one idea, short paragraphs, a real example if one is implied
by the idea, a practical takeaway, and a closing "P.S." question).
Return only the final post text, starting with the hook.`;
}
