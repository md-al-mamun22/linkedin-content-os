// Content OS — core methodology data (niche-agnostic)
// This file encodes the 6-step content methodology + hook pattern library.
// Fork this file to tune wording for your own brand, but the structure is
// deliberately kept generic so anyone can plug in their own niche.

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
    label: "Contrast",
    description: "Say what people think they need, then say what they actually need.",
    template: "Most {{audience}} don't need {{assumed_solution}}. They need {{real_solution}}.",
    example: "Most coaches don't need another fancy website. They need a better path to booked calls."
  },
  {
    id: "number_time",
    label: "Number / Time",
    description: "Lead with a specific, concrete number or time figure.",
    template: "{{specific_number_or_time}} {{consequence_or_result}}.",
    example: "7x more likely to qualify a lead if you reply within the first hour."
  },
  {
    id: "confession",
    label: "Confession",
    description: "Admit a belief you used to hold that turned out to be wrong.",
    template: "I used to think {{old_belief}}. {{what_changed_your_mind}}.",
    example: "I used to think a beautiful website was enough."
  }
];

const HOOK_RULES = [
  "Lead with the single most specific, concrete element you have — a number, a name, a moment — never a vague setup line.",
  "No em dashes and no emojis in the hook itself.",
  "Keep the hook at or under ~210 characters.",
  "Curiosity must be relevant to the body that follows — never a bait-and-switch.",
  "Never exaggerate or invent a number, result or story you don't actually have."
];

const BODY_RULES = [
  "One idea per post. Don't stack two lessons into one post.",
  "Short lines and short paragraphs — this is a scroll-stopper format, not an essay.",
  "Include one concrete example from your own work or experience wherever possible.",
  "Give the reader a practical takeaway they can apply today, not just an observation.",
  "Use plain, conversational language your audience actually uses — avoid insider jargon unless your audience is technical.",
  "End with a 'P.S.' line that asks a genuine question, to start conversation in the comments.",
  "Use a soft call-to-action only on a minority of posts (roughly 2 in 5) — don't pitch every time.",
  "Target length for a LinkedIn post: roughly 120-250 words."
];

// The 6-step methodology this whole tool is built around.
const METHODOLOGY_STEPS = [
  {
    step: 1,
    name: "Fix your audience",
    detail: "Decide exactly who you're writing for — one specific kind of person, not 'everyone in my industry'. A post written for one person reads clearer than a post written for a crowd."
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
    detail: "The first 1-3 lines decide whether someone clicks 'see more'. Lead with a specific number, problem or result — never a generic opener."
  },
  {
    step: 5,
    name: "Write the body",
    detail: "One idea, short paragraphs, a real example, and a closing question or next step to build comments."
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

if (typeof module !== "undefined") {
  module.exports = { HOOK_PATTERNS, HOOK_RULES, BODY_RULES, METHODOLOGY_STEPS, DEFAULT_PILLAR_SUGGESTIONS };
}
