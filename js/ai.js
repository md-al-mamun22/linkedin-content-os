// BYOK (bring-your-own-key) AI calls, made directly from the browser to the
// provider's API using the user's own key. The key is stored only in
// localStorage on the user's machine and is sent only to the provider's own
// HTTPS endpoint — never to any server of ours, because there is no server.

const MODEL_DEFAULTS = {
  anthropic: "claude-sonnet-4-5-20250929",
  openai: "gpt-4o-mini"
};

function buildSystemPrompt(profile) {
  const pillars = (profile.pillars || []).map(p => `- ${p}`).join("\n");
  return `You are a LinkedIn ghostwriter and content strategist.

## Who you're writing for
- Niche / industry: ${profile.niche || "(not set)"}
- Audience (ICP): ${profile.audience || "(not set)"}
- What they offer: ${profile.offers || "(not set)"}
- Brand voice: ${profile.voice || "conversational, honest, no hype"}

## Content pillars in rotation
${pillars || "(no pillars set yet)"}

## Hard rules for hooks (first 1-3 lines)
${HOOK_RULES.map(r => `- ${r}`).join("\n")}

## Hard rules for the body
${BODY_RULES.map(r => `- ${r}`).join("\n")}

## Critical honesty rule
Never invent a statistic, client result, number of clients, or story that
wasn't given to you in the idea/input. If a claim needs a real number you
don't have, write [ADD REAL NUMBER] instead of making one up.

Respond ONLY with the requested output, no preamble, no meta-commentary.`;
}

async function callAnthropic(apiKey, model, systemPrompt, userPrompt) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true"
    },
    body: JSON.stringify({
      model: model || MODEL_DEFAULTS.anthropic,
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }]
    })
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Anthropic API error (${res.status}): ${text}`);
  }
  const data = await res.json();
  return (data.content || []).map(block => block.text || "").join("\n").trim();
}

async function callOpenAI(apiKey, model, systemPrompt, userPrompt) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: model || MODEL_DEFAULTS.openai,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ]
    })
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${text}`);
  }
  const data = await res.json();
  return (data.choices?.[0]?.message?.content || "").trim();
}

async function generateWithAI(userPrompt) {
  const settings = Store.getSettings();
  const profile = Store.getProfile() || {};
  if (!settings.apiKey) {
    throw new Error("No API key set. Add one in Settings first.");
  }
  const systemPrompt = buildSystemPrompt(profile);
  if (settings.provider === "openai") {
    return callOpenAI(settings.apiKey, settings.model, systemPrompt, userPrompt);
  }
  return callAnthropic(settings.apiKey, settings.model, systemPrompt, userPrompt);
}

// Builds the exact instruction sent to the model for hook generation.
function buildHookPrompt(idea) {
  const patterns = HOOK_PATTERNS.map(p => `- ${p.label}: ${p.description} (e.g. "${p.example}")`).join("\n");
  return `Idea / raw note: "${idea.text}"
Pillar: ${idea.pillar || "(unspecified)"}
Source: ${idea.source || "(unspecified)"}

Write 4 different hook options (first 1-3 lines of a LinkedIn post) for this idea,
each using a DIFFERENT pattern from this list:
${patterns}

Format your answer as a numbered list: "1. [Pattern name] — hook text".`;
}

// Builds the exact instruction sent to the model for full draft generation.
function buildDraftPrompt(idea, chosenHook) {
  return `Idea / raw note: "${idea.text}"
Pillar: ${idea.pillar || "(unspecified)"}
Chosen hook to open the post with: "${chosenHook}"

Write the full LinkedIn post body that follows this hook. Follow the body
rules exactly (one idea, short paragraphs, a real example if one is implied
by the idea, a practical takeaway, and a closing "P.S." question).
Return only the final post text, starting with the hook.`;
}
