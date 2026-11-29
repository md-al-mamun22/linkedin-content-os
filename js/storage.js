// Tiny localStorage wrapper. Everything in this app lives in the browser only.
// Nothing is ever sent anywhere except a direct, user-initiated call to the
// AI provider the user configured in Settings (using their own API key).

const STORE_KEYS = {
  profile: "contentos_profile",      // niche, audience, offers, pillars, voice
  ideas: "contentos_ideas",          // idea bank entries
  drafts: "contentos_drafts",        // generated hooks/drafts
  plan: "contentos_plan",            // batch planner assignments (day -> draftId)
  planPreview: "contentos_plan_preview", // last generated (not-yet-approved) Content Plan batch, so a reload doesn't lose it
  settings: "contentos_settings"     // AI provider + api key (local only)
};

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    console.warn("Failed to parse stored data for", key, e);
    return fallback;
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

const Store = {
  getProfile() {
    return loadJSON(STORE_KEYS.profile, null);
  },
  saveProfile(profile) {
    saveJSON(STORE_KEYS.profile, profile);
  },
  getIdeas() {
    return loadJSON(STORE_KEYS.ideas, []);
  },
  saveIdeas(ideas) {
    saveJSON(STORE_KEYS.ideas, ideas);
  },
  addIdea(idea) {
    const ideas = Store.getIdeas();
    idea.id = idea.id || crypto.randomUUID();
    idea.createdAt = idea.createdAt || new Date().toISOString();
    ideas.unshift(idea);
    Store.saveIdeas(ideas);
    return idea;
  },
  deleteIdea(id) {
    Store.saveIdeas(Store.getIdeas().filter(i => i.id !== id));
  },
  getDrafts() {
    return loadJSON(STORE_KEYS.drafts, []);
  },
  saveDrafts(drafts) {
    saveJSON(STORE_KEYS.drafts, drafts);
  },
  addDraft(draft) {
    const drafts = Store.getDrafts();
    draft.id = draft.id || crypto.randomUUID();
    draft.createdAt = draft.createdAt || new Date().toISOString();
    drafts.unshift(draft);
    Store.saveDrafts(drafts);
    return draft;
  },
  updateDraft(id, patch) {
    const drafts = Store.getDrafts().map(d => d.id === id ? { ...d, ...patch } : d);
    Store.saveDrafts(drafts);
  },
  deleteDraft(id) {
    Store.saveDrafts(Store.getDrafts().filter(d => d.id !== id));
  },
  getPlan() {
    return loadJSON(STORE_KEYS.plan, {});
  },
  savePlan(plan) {
    saveJSON(STORE_KEYS.plan, plan);
  },
  getPlanPreview() {
    return loadJSON(STORE_KEYS.planPreview, null);
  },
  savePlanPreview(preview) {
    saveJSON(STORE_KEYS.planPreview, preview);
  },
  clearPlanPreview() {
    localStorage.removeItem(STORE_KEYS.planPreview);
  },
  getSettings() {
    return loadJSON(STORE_KEYS.settings, { provider: "anthropic", apiKey: "", model: "" });
  },
  saveSettings(settings) {
    saveJSON(STORE_KEYS.settings, settings);
  },
  exportAll() {
    return {
      profile: Store.getProfile(),
      ideas: Store.getIdeas(),
      drafts: Store.getDrafts(),
      plan: Store.getPlan()
      // settings/apiKey intentionally excluded from export
    };
  }
};
