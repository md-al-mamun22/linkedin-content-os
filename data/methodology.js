// Content OS — core methodology data (niche-agnostic)
// This file encodes the content methodology + hook pattern library, drawing
// on two public sources: a standard "6-step content system" (audience ->
// pillars -> idea capture -> hook -> body -> batch writing) and LinkedIn
// creator Lara Acosta's publicly documented frameworks (SMPV positioning,
// the SLAY post structure, and her hook patterns). Fork this file to tune
// wording for your own brand — the structure is deliberately kept generic
// so anyone can plug in their own niche.

// ---- Positioning: SMPV (pin one skill, pick one market, solve one problem) ----
// Popularized by Lara Acosta. The point: every post should sit inside this
// one box, so the algorithm (and your readers) know exactly what you're
// "the person for". Posts that wander outside it dilute the signal.
const SMPV_FRAMEWORK = {
  name: "SMPV positioning",
  fields: [
    { key: "coreSkill", label: "The one skill you're known for", hint: "Pin ONE thing, not a list. e.g. 'WordPress speed optimization', not 'web design, SEO, and automation'." },
    { key: "targetMarket", label: "The one market you serve", hint: "A specific group, not 'small businesses'. e.g. 'coaches and consultants'." },
    { key: "problemSolved", label: "The one problem you solve for them", hint: "e.g. 'their website doesn't convert visitors into booked calls'." }
  ],
  note: "Every post should connect back to this triangle. If a post idea doesn't touch your skill, your market, or their problem, it's probably better saved for a personal account."
};

// ICP vs IFP — write for both, not only the buyer.
const AUDIENCE_LAYERS = {
  icp: { label: "ICP — Ideal Client Persona", detail: "The people who actually buy from you." },
  ifp: { label: "IFP — Ideal Follower Persona", detail: "People who may never buy, but like, comment and share. Their engagement is what gets a post shown to more people. Writing only for the ICP makes posts sound like a sales page; writing for the IFP too is what makes a post spread." }
};

// ---- Hook pattern library (merged: content.io/Sabbir-style + Lara Acosta) ----
const HOOK_PATTERNS = [
  {
    id: "loss",
    label: "Loss",
    description: "State what the reader is losing right now by not acting.",
    template: "{{negative_consequence}} is costing you {{specific_thing_lost}} every single day.",
    example: "Your website isn't losing you clients. What happens after someone fills your form is."
  },
  {
    id: "pov",
    label: "POV",
    description: "Drop the reader directly into a specific moment from someone else's eyes.",
    template: "POV: {{specific_scenario_from_someone_elses_perspective}}.",
    example: "POV: a client tries to book you."
  },
  {
    id: "before_after",
    label: "Before / After",
    description: "Open with a stark contrast between a before state and an after state.",
    template: "{{before_state}}. Then {{after_state}}.",
    example: "She used to lose 3 leads a week. Now she loses zero."
  },
  {
    id: "contrast",
    label: "Contrast / Bold claim",
    description: "Say what people think they need (or believe), then say what's actually true.",
    template: "Most {{audience}} don't need {{assumed_solution}}. They need {{real_solution}}.",
    example: "Most coaches don't need another fancy website. They need a better path to booked calls."
  },
  {
    id: "number_time",
    label: "Number / Result",
    description: "Lead with a specific, concrete number, result, or time figure.",
    template: "{{specific_number_or_time}} {{consequence_or_result}}.",
    example: "7x more likely to qualify a lead if you reply within the first hour."
  },
  {
    id: "confession",
    label: "Confession",
    description: "Admit a belief you used to hold that turned out to be wrong.",
    template: "I used to think {{old_belief}}. {{what_changed_your_mind}}.",
    example: "I used to think a beautiful website was enough."
  },
  {
    id: "mistake",
    label: "Mistake",
    description: "Name a common mistake your audience makes, and promise a better way.",
    template: "{{audience}} keep making this one mistake with {{topic}}.",
    example: "Coaches keep making this one mistake with their booking page."
  },
  {
    id: "secret",
    label: "Secret / overlooked",
    description: "Point to something overlooked that changed your (or a client's) results.",
    template: "Nobody talks about {{overlooked_thing}}. It's the reason {{result}}.",
    example: "Nobody talks about reply speed. It's the reason half your leads book with someone else."
  },
  {
    id: "list_promise",
    label: "List promise",
    description: "Offer a numbered set of lessons, naming what they cost you to learn.",
    template: "{{number}} things {{topic}} taught me — {{what_it_cost}}.",
    example: "5 things building 100+ websites taught me about why visitors don't book calls."
  }
];

const HOOK_RULES = [
  "Lead with the single most specific, concrete element you have — a number, a name, a moment — never a vague setup line.",
  "Be specific: a hook with a number, a name, or a clear result gets read; a vague one gets skipped.",
  "Treat the first line as existing only to earn a read of the second line.",
  "No em dashes and no emojis in the hook itself.",
  "Keep the hook at or under ~210 characters.",
  "Curiosity must be relevant to the body that follows — never a bait-and-switch.",
  "Never exaggerate or invent a number, result or story you don't actually have.",
  "Write 3-5 hook variants for the same idea before picking the strongest one.",
  "Copy the STRUCTURE of a hook pattern, never the exact wording — fill it with your own story, numbers and voice."
];

// ---- Two selectable body frameworks ----
const BODY_FRAMEWORKS = [
  {
    id: "practical",
    label: "Practical / how-to (default)",
    rules: [
      "One idea per post. Don't stack two lessons into one post.",
      "Short lines and short paragraphs — this is a scroll-stopper format, not an essay.",
      "Include one concrete example from your own work or experience wherever possible.",
      "Give the reader a practical takeaway they can apply today, not just an observation.",
      "Use plain, conversational language your audience actually uses — avoid insider jargon unless your audience is technical.",
      "End with a 'P.S.' line that asks a genuine question, to start conversation in the comments.",
      "Use a soft call-to-action only on a minority of posts (roughly 2 in 5) — don't pitch every time.",
      "Target length for a LinkedIn post: roughly 120-250 words."
    ]
  },
  {
    id: "slay",
    label: "SLAY (Story, Lesson, Actionable advice, You)",
    rules: [
      "S — Story: open with a short, real moment. People connect with a specific story more than a lecture.",
      "L — Lesson: name the one main thing you learned from that moment. Just one.",
      "A — Actionable advice: give clear steps the reader can try today. Most posts skip this — including it is what makes yours stand out.",
      "Y — You: close by handing the post back to the reader, with a question or a small invitation to try something.",
      "Keep lines short — one idea per line in the body.",
      "End with a two-line 'power ending' that summarizes the point, then a call-to-action question that invites comments."
    ]
  }
];

// The 6-step methodology this whole tool is built around.
const METHODOLOGY_STEPS = [
  {
    step: 1,
    name: "Fix your positioning (SMPV) and audience",
    detail: "Pin one skill, one market, one problem — and decide who specifically you're writing for, not 'everyone in my industry'. Write for both your actual buyers (ICP) and the people who just engage (IFP); engagement from the IFP is what gets a post shown more widely."
  },
  {
    step: 2,
    name: "Pick 3-4 content pillars",
    detail: "Choose pillars that map to your actual offer: e.g. how-to tips, case studies, lessons from your own work, behind-the-scenes. Every post for the next months should fall inside one of these."
  },
  {
    step: 3,
    name: "Capture ideas continuously",
    detail: "Keep a running log: questions people ask you repeatedly, questions that show up in comments, mistakes you learned from on a project, what competitors/creators in your space are posting about. A week of noticing usually yields 10-15 raw ideas."
  },
  {
    step: 4,
    name: "Write the hook",
    detail: "The first 1-3 lines decide whether someone clicks 'see more'. Lead with a specific number, problem or result — never a generic opener. Write several options, pick the strongest."
  },
  {
    step: 5,
    name: "Write the body",
    detail: "Pick a body framework (practical how-to, or SLAY storytelling) and follow it consistently: one idea, short lines, a real example, and a closing question or next step to build comments."
  },
  {
    step: 6,
    name: "Batch-write weekly",
    detail: "Set aside one session a week to write and schedule a minimum of 3-4 posts at once, instead of writing under daily pressure."
  }
];

const DEFAULT_PILLAR_SUGGESTIONS = [
  "How-to / educational tips in your niche",
  "Case studies & client results (named, with permission)",
  "Lessons from your own work / mistakes you fixed",
  "Behind-the-scenes of how you actually work",
  "Industry commentary / contrarian takes",
  "Personal / founder story"
];

// "Unslop" rules — write like a person, not like a generic AI assistant.
// Keeps generated posts from reading as obvious AI output.
const ANTI_SLOP_RULES = [
  "No em dashes anywhere in the post.",
  "No formulaic rule-of-three lists (\"X, Y, and Z\") used as a crutch — only use three items when there really are three, not as a rhythm habit.",
  "No bullet lists with bold mini-headers (e.g. '**Speed:** ...'). Write in plain sentences and short lines instead.",
  "Banned stock phrases: 'in today's fast-paced world', 'let's dive in', 'at the end of the day', 'game-changer', 'unlock', 'unleash', 'in conclusion', 'it's important to note', 'navigating the landscape of', 'delve into', 'moreover', 'furthermore'.",
  "No 'atmospheric opener' scene-setting ('Picture this:', 'Imagine a world where...') unless the idea is genuinely a story that needs it.",
  "No manufactured, tidy 'moral of the story' closing line that just restates the hook in different words — end on the P.S. question/CTA instead, nothing after it.",
  "Vary sentence length on purpose — don't fall into a rhythm of every sentence being 4-7 words long.",
  "Sound like a specific person with specific opinions, not a neutral summary of the topic."
];

// Formatting/structure rules specific to how LinkedIn's feed and algorithm
// actually treat a post — separate from "sound human" (ANTI_SLOP_RULES) and
// separate from the body framework (which covers argument structure).
const LINKEDIN_FORMATTING_RULES = [
  "Short paragraphs: 1-3 sentences each, then a line break. Big text blocks get skipped in the feed.",
  "No links inside the post body (LinkedIn's feed shows posts with outbound links to fewer people). If a link is essential, say 'link in the first comment' instead of pasting it.",
  "No more than one or two emoji in the whole post, only if the brand voice calls for it — never one per line and never as bullet markers.",
  "End with ONE genuine, specific question or prompt that invites a real reply — not a generic 'thoughts?' or 'agree?' tacked on. It should be something only someone who actually has the experience could answer, so replies carry real information instead of just emoji reactions.",
  "The CTA/question at the end should follow naturally from the post's actual content, not feel bolted on as an afterthought."
];

// ---- Post types: the GOAL of a post (separate from the pillar, which is the TOPIC) ----
// A weekly rhythm of goals keeps the feed from being all selling or all
// teaching: growth posts reach new people, authority posts prove you know
// the work, sales posts ask for the next step, personal posts build trust.
// "Meme" is a funny, light Growth format, kept as its own option so the
// weekly template can say exactly which day it falls on.
const POST_TYPES = [
  {
    id: "growth",
    label: "Growth",
    goal: "Reach new people: relatable, easy to comment on and share.",
    rules: [
      "Write for the IFP (people who engage and share), not only for buyers.",
      "Open with a problem, opinion or situation that anyone in this market instantly recognises.",
      "No pitch, no offer, no link. The only job is reach and conversation.",
      "End with one question that many people can answer from their own experience."
    ]
  },
  {
    id: "authority",
    label: "Authority",
    goal: "Prove you know the work: teach one thing completely.",
    rules: [
      "Teach ONE thing the reader can save and use today: a how-to, template, checklist or framework.",
      "Give the real steps or wording, not a teaser. A reader should be able to use it without asking you.",
      "Show experience only through examples that were given in the idea or story fields.",
      "No hard pitch. At most one soft line at the very end, and only if it fits naturally."
    ]
  },
  {
    id: "meme",
    label: "Meme (Growth)",
    goal: "Reach new people with a light, funny, relatable post.",
    rules: [
      "Short: a one-line setup and a punchline, roughly 20-70 words in total.",
      "The joke must come from a frustration the audience really shares. Kind humour, never mocking a real person.",
      "No pitch, no link, no hashtags, no lesson list.",
      "After the post, add one line starting with 'IMAGE IDEA:' describing the simple visual that carries the joke."
    ]
  },
  {
    id: "sales",
    label: "Sales",
    goal: "Move a ready reader to the next step with your offer.",
    rules: [
      "Name the offer from the profile plainly: what it is, who it is for, what changes for them.",
      "Move the reader through the Stranger-to-Buyer path in order: this is for me, the problem is serious, their usual approach will not work, a better way exists, it will work for me, act now.",
      "Give ONE clear next step (a DM, or a comment keyword). No pressure language and no fake scarcity.",
      "Use only proof, prices and results that were given to you. If proof is missing, write [ADD REAL PROOF]."
    ]
  },
  {
    id: "personal",
    label: "Personal",
    goal: "Build trust: a real moment from your own life or work.",
    rules: [
      "Story first. Tell one real moment simply, then one honest lesson. No advice list.",
      "Use ONLY the facts given in the idea and in the story fields. Never invent a scene, a quote, a name or a feeling.",
      "If a real detail is missing, write [ADD YOUR REAL STORY DETAIL] instead of making one up.",
      "Keep it warm and plain. A soft question at the end is enough, no pitch."
    ]
  }
];

// Day 1 to Day 7 of the weekly cycle. Editable in Setup.
const DEFAULT_WEEKLY_TEMPLATE = ["growth", "authority", "growth", "authority", "meme", "sales", "personal"];
const DEFAULT_CYCLE_START = "Tue"; // weekday that is "Day 1" of the cycle

function postTypeById(id) {
  return POST_TYPES.find(p => p.id === id) || null;
}

function postTypeLabel(id) {
  const t = postTypeById(id);
  return t ? t.label : "";
}

// Always returns exactly 7 valid post-type ids, falling back to the default
// rhythm for anything missing or unknown.
function getWeeklyTemplate(profile) {
  const saved = profile && Array.isArray(profile.weeklyTemplate) ? profile.weeklyTemplate : [];
  return DEFAULT_WEEKLY_TEMPLATE.map((fallback, i) => postTypeById(saved[i]) ? saved[i] : fallback);
}

// Three follow-up comments the author pins under their own post after
// publishing, each adding something the post did not say.
const PINNED_COMMENT_RULES = [
  "Write exactly 3 follow-up comments the author will post under their own post after publishing it.",
  "Each one must add something NEW that the post did not say (for example a template, a short checklist, a deeper point or an honest limit). Never repeat the post.",
  "Each is 1-3 short sentences, plain and human, no hashtags.",
  "Do not invent numbers, names or results. Use only facts that were given to you.",
  "The third may end with a soft next step only for Authority and Sales posts; for other types end it with a question."
];

if (typeof module !== "undefined") {
  module.exports = {
    HOOK_PATTERNS, HOOK_RULES, BODY_FRAMEWORKS, METHODOLOGY_STEPS,
    DEFAULT_PILLAR_SUGGESTIONS, SMPV_FRAMEWORK, AUDIENCE_LAYERS, ANTI_SLOP_RULES,
    LINKEDIN_FORMATTING_RULES, POST_TYPES, DEFAULT_WEEKLY_TEMPLATE, DEFAULT_CYCLE_START,
    PINNED_COMMENT_RULES, postTypeById, postTypeLabel, getWeeklyTemplate
  };
}
