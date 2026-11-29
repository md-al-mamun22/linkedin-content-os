// Content OS — main app logic. Vanilla JS, no build step, no backend.

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const RECYCLE_DAYS = 28; // ~4 weeks — flag posts older than this for recycling

let state = {
  tab: "setup"
};

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (v === null || v === undefined) return;
    if (k === "class") node.className = v;
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
    else if (k === "html") node.innerHTML = v;
    else if (k === "selected" && v) node.selected = true;
    else node.setAttribute(k, v);
  });
  (Array.isArray(children) ? children : [children]).forEach(c => {
    if (c === null || c === undefined) return;
    node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
  });
  return node;
}

function setTab(tab) {
  state.tab = tab;
  render();
}

function render() {
  const root = document.getElementById("app");
  root.innerHTML = "";
  root.appendChild(renderNav());
  const main = el("main", { class: "main" });
  main.appendChild(renderTab());
  root.appendChild(main);
}

function renderNav() {
  const tabs = [
    ["setup", "1. Setup"],
    ["ideas", "2. Idea Bank"],
    ["drafts", "3. Hooks & Drafts"],
    ["planner", "4. Batch Planner"],
    ["export", "5. Export"],
    ["settings", "Settings"]
  ];
  return el("nav", { class: "nav" }, [
    el("div", { class: "brand" }, "📋 Content OS"),
    el("div", { class: "tabs" }, tabs.map(([id, label]) =>
      el("button", {
        class: "tab" + (state.tab === id ? " active" : ""),
        onclick: () => setTab(id)
      }, label)
    ))
  ]);
}

function renderTab() {
  switch (state.tab) {
    case "setup": return renderSetup();
    case "ideas": return renderIdeas();
    case "drafts": return renderDrafts();
    case "planner": return renderPlanner();
    case "export": return renderExport();
    case "settings": return renderSettings();
    default: return el("div");
  }
}

// ---------- 1. Setup ----------
function renderSetup() {
  const profile = Store.getProfile() || { niche: "", audience: "", offers: "", voice: "", pillars: [] };
  const container = el("div", { class: "panel" });

  container.appendChild(el("h2", {}, "Setup your content foundation"));
  container.appendChild(el("p", { class: "hint" },
    "This is niche-agnostic — fill it in for whatever you do (freelancer, coach, agency, creator). Everything downstream (hooks, drafts, planner) uses what you set here."));

  const niche = inputField("Niche / what you do", profile.niche, "e.g. WordPress speed optimization for coaches");
  const audience = textareaField("Audience / ICP — who exactly are you writing for?", profile.audience,
    "e.g. Established but overworked coaches who already have clients but lose leads to slow follow-up.");
  const offers = textareaField("What you offer (your ladder, free to paid)", profile.offers,
    "e.g. Free audit -> Speed fix ($500) -> Full system ($2500) -> Monthly care ($200/mo)");
  const voice = inputField("Brand voice (a few words)", profile.voice, "e.g. conversational, honest, no hype");

  // Autosave each field on every keystroke so that an unrelated re-render
  // (e.g. clicking a pillar chip) never discards text the user already typed.
  autosaveField("niche", niche.input);
  autosaveField("audience", audience.input);
  autosaveField("offers", offers.input);
  autosaveField("voice", voice.input);

  container.appendChild(niche.wrap);
  container.appendChild(audience.wrap);
  container.appendChild(offers.wrap);
  container.appendChild(voice.wrap);

  container.appendChild(el("h3", {}, "Content pillars (3-4)"));
  container.appendChild(el("p", { class: "hint" }, "Suggestions, click to add: "));
  const suggestWrap = el("div", { class: "chips" },
    DEFAULT_PILLAR_SUGGESTIONS.map(s => el("button", {
      class: "chip",
      onclick: () => { addPillarTag(s); }
    }, s))
  );
  container.appendChild(suggestWrap);

  const pillarListId = "pillar-list";
  const pillarList = el("div", { id: pillarListId, class: "pillar-list" });
  (profile.pillars || []).forEach((p, i) => pillarList.appendChild(pillarTagEl(p, i)));
  container.appendChild(pillarList);

  const customPillarInput = el("input", { type: "text", placeholder: "Add a custom pillar and press Enter",
    onkeydown: (e) => {
      if (e.key === "Enter" && e.target.value.trim()) {
        addPillarTag(e.target.value.trim());
        e.target.value = "";
      }
    }
  });
  container.appendChild(customPillarInput);

  container.appendChild(el("button", {
    class: "primary",
    onclick: () => {
      const updated = {
        niche: niche.input.value,
        audience: audience.input.value,
        offers: offers.input.value,
        voice: voice.input.value,
        pillars: Store.getProfile()?.pillars || []
      };
      Store.saveProfile(updated);
      toast("Saved.");
    }
  }, "Save setup"));

  container.appendChild(el("h3", {}, "The 6-step methodology this tool follows"));
  const steps = el("ol", { class: "methodology" });
  METHODOLOGY_STEPS.forEach(s => steps.appendChild(el("li", {}, [el("strong", {}, s.name + ". "), s.detail])));
  container.appendChild(steps);

  return container;
}

function autosaveField(key, inputEl) {
  inputEl.addEventListener("input", () => {
    const profile = Store.getProfile() || { pillars: [] };
    profile[key] = inputEl.value;
    Store.saveProfile(profile);
  });
}

function pillarTagEl(name, index) {
  return el("span", { class: "pillar-tag" }, [
    name,
    el("button", { class: "pillar-remove", onclick: () => removePillarTag(index) }, "×")
  ]);
}

function addPillarTag(name) {
  const profile = Store.getProfile() || { pillars: [] };
  profile.pillars = profile.pillars || [];
  if (!profile.pillars.includes(name)) profile.pillars.push(name);
  Store.saveProfile(profile);
  render();
}

function removePillarTag(index) {
  const profile = Store.getProfile() || { pillars: [] };
  profile.pillars.splice(index, 1);
  Store.saveProfile(profile);
  render();
}

// ---------- 2. Idea Bank ----------
function renderIdeas() {
  const container = el("div", { class: "panel" });
  container.appendChild(el("h2", {}, "Idea Bank"));
  container.appendChild(el("p", { class: "hint" },
    "Log ideas the moment they happen: a question a client asked, a comment someone left, a mistake you fixed, something a competitor posted."));

  const profile = Store.getProfile() || { pillars: [] };

  const sourceSelect = el("select", {}, [
    el("option", { value: "client_question" }, "Client meeting question"),
    el("option", { value: "comment_question" }, "Comment / DM question"),
    el("option", { value: "mistake_learned" }, "Mistake / lesson from a project"),
    el("option", { value: "competitor" }, "Competitor / creator angle"),
    el("option", { value: "other" }, "Other / free note")
  ]);

  const pillarSelect = el("select", {},
    [el("option", { value: "" }, "— pillar (optional) —")]
      .concat((profile.pillars || []).map(p => el("option", { value: p }, p)))
  );

  const ideaText = el("textarea", { rows: "3", placeholder: "What's the idea, in a sentence or two?" });

  container.appendChild(el("div", { class: "form-row" }, [
    labeledWrap("Source", sourceSelect),
    labeledWrap("Pillar", pillarSelect)
  ]));
  container.appendChild(labeledWrap("Idea", ideaText));

  container.appendChild(el("button", {
    class: "primary",
    onclick: () => {
      if (!ideaText.value.trim()) return;
      Store.addIdea({
        text: ideaText.value.trim(),
        source: sourceSelect.value,
        pillar: pillarSelect.value
      });
      render();
    }
  }, "Add idea"));

  container.appendChild(el("h3", {}, "Saved ideas"));
  const ideas = Store.getIdeas();
  if (!ideas.length) {
    container.appendChild(el("p", { class: "hint" }, "No ideas yet."));
  } else {
    const list = el("div", { class: "idea-list" });
    ideas.forEach(idea => {
      list.appendChild(el("div", { class: "idea-card" }, [
        el("div", { class: "idea-meta" }, `${sourceLabel(idea.source)}${idea.pillar ? " · " + idea.pillar : ""}`),
        el("div", { class: "idea-text" }, idea.text),
        el("div", { class: "idea-actions" }, [
          el("button", { onclick: () => { setTab("drafts"); state.activeIdeaId = idea.id; render(); } }, "Turn into hooks →"),
          el("button", { class: "danger", onclick: () => { Store.deleteIdea(idea.id); render(); } }, "Delete")
        ])
      ]));
    });
    container.appendChild(list);
  }
  return container;
}

function sourceLabel(source) {
  return {
    client_question: "Client question",
    comment_question: "Comment/DM question",
    mistake_learned: "Lesson learned",
    competitor: "Competitor angle",
    other: "Note"
  }[source] || "Note";
}

// ---------- 3. Hooks & Drafts ----------
function renderDrafts() {
  const container = el("div", { class: "panel" });
  container.appendChild(el("h2", {}, "Hooks & Drafts"));

  const ideas = Store.getIdeas();
  const activeId = state.activeIdeaId || (ideas[0] && ideas[0].id);
  const idea = ideas.find(i => i.id === activeId);

  const ideaSelect = el("select", {
    onchange: (e) => { state.activeIdeaId = e.target.value; render(); }
  }, ideas.map(i => el("option", { value: i.id, selected: i.id === activeId ? "selected" : null }, truncate(i.text, 60))));

  container.appendChild(labeledWrap("Pick an idea", ideaSelect));

  if (!idea) {
    container.appendChild(el("p", { class: "hint" }, "Add an idea in the Idea Bank first."));
    return container;
  }

  container.appendChild(el("div", { class: "idea-card" }, [
    el("div", { class: "idea-meta" }, `${sourceLabel(idea.source)}${idea.pillar ? " · " + idea.pillar : ""}`),
    el("div", { class: "idea-text" }, idea.text)
  ]));

  container.appendChild(el("h3", {}, "Rule-based hook starters (no AI needed)"));
  const ruleHookList = el("div", { class: "hook-grid" });
  HOOK_PATTERNS.forEach(p => {
    ruleHookList.appendChild(el("div", { class: "hook-card" }, [
      el("div", { class: "hook-pattern" }, p.label),
      el("div", { class: "hook-example" }, `"${p.example}"`),
      el("div", { class: "hook-hint" }, p.description)
    ]));
  });
  container.appendChild(ruleHookList);

  container.appendChild(el("h3", {}, "Generate with your AI key"));
  const aiOutput = el("div", { class: "ai-output" });
  const status = Store.getSettings().apiKey ? "" : " (set an API key in Settings first)";
  container.appendChild(el("button", {
    class: "primary",
    onclick: async () => {
      aiOutput.textContent = "Generating...";
      try {
        const result = await generateWithAI(buildHookPrompt(idea));
        aiOutput.textContent = result;
        aiOutput.dataset.lastHooks = result;
      } catch (err) {
        aiOutput.textContent = "Error: " + err.message;
      }
    }
  }, "Generate 4 hook options" + status));
  container.appendChild(aiOutput);

  container.appendChild(el("h3", {}, "Full draft"));
  const chosenHookInput = el("textarea", { rows: "2", placeholder: "Paste or write the hook you want to open with" });
  container.appendChild(labeledWrap("Chosen hook", chosenHookInput));
  const draftOutput = el("div", { class: "ai-output" });
  container.appendChild(el("button", {
    class: "primary",
    onclick: async () => {
      if (!chosenHookInput.value.trim()) { draftOutput.textContent = "Pick/write a hook first."; return; }
      draftOutput.textContent = "Generating...";
      try {
        const result = await generateWithAI(buildDraftPrompt(idea, chosenHookInput.value.trim()));
        draftOutput.textContent = result;
        draftOutput.dataset.lastDraft = result;
      } catch (err) {
        draftOutput.textContent = "Error: " + err.message;
      }
    }
  }, "Generate full draft"));
  container.appendChild(draftOutput);

  container.appendChild(el("button", {
    class: "secondary",
    onclick: () => {
      if (!draftOutput.textContent || draftOutput.textContent === "Generating...") return;
      Store.addDraft({
        ideaId: idea.id,
        pillar: idea.pillar || "",
        hook: chosenHookInput.value.trim(),
        body: draftOutput.textContent,
        status: "draft"
      });
      toast("Saved to drafts.");
    }
  }, "Save this draft"));

  return container;
}

function truncate(s, n) { return s.length > n ? s.slice(0, n) + "…" : s; }

// ---------- 4. Batch Planner ----------
function renderPlanner() {
  const container = el("div", { class: "panel" });
  container.appendChild(el("h2", {}, "Batch Planner"));
  container.appendChild(el("p", { class: "hint" },
    "Assign saved drafts to days. The tool warns (doesn't block) if two consecutive scheduled days share the same pillar, and flags old posts for recycling."));

  const drafts = Store.getDrafts();
  const plan = Store.getPlan();

  const grid = el("div", { class: "planner-grid" });
  let lastPillar = null;
  WEEKDAYS.forEach(day => {
    const assignedId = plan[day];
    const assigned = drafts.find(d => d.id === assignedId);
    const warn = assigned && lastPillar && assigned.pillar && assigned.pillar === lastPillar;
    if (assigned) lastPillar = assigned.pillar;

    const select = el("select", {
      onchange: (e) => {
        plan[day] = e.target.value || undefined;
        Store.savePlan(plan);
        render();
      }
    }, [el("option", { value: "" }, "— none —")].concat(
      drafts.map(d => el("option", {
        value: d.id,
        selected: d.id === assignedId ? "selected" : null
      }, `${d.pillar ? "[" + d.pillar + "] " : ""}${truncate(d.hook || d.body || "", 40)}`))
    ));

    grid.appendChild(el("div", { class: "planner-day" + (warn ? " warn" : "") }, [
      el("div", { class: "planner-day-label" }, day),
      select,
      warn ? el("div", { class: "warn-text" }, "⚠ same pillar as previous day") : null
    ]));
  });
  container.appendChild(grid);

  container.appendChild(el("h3", {}, "Recycling watch"));
  const now = Date.now();
  const stale = drafts.filter(d => (now - new Date(d.createdAt).getTime()) / 86400000 > RECYCLE_DAYS);
  if (!stale.length) {
    container.appendChild(el("p", { class: "hint" }, "Nothing old enough to recycle yet."));
  } else {
    const list = el("ul");
    stale.forEach(d => list.appendChild(el("li", {}, `${truncate(d.hook || d.body, 60)} — ${Math.floor((now - new Date(d.createdAt).getTime()) / 86400000)} days old`)));
    container.appendChild(list);
    container.appendChild(el("p", { class: "hint" }, "These are good candidates to rewrite with a new hook/visual and re-post."));
  }

  return container;
}

// ---------- 5. Export ----------
function renderExport() {
  const container = el("div", { class: "panel" });
  container.appendChild(el("h2", {}, "Export"));

  const drafts = Store.getDrafts();
  container.appendChild(el("h3", {}, "Saved drafts"));
  if (!drafts.length) {
    container.appendChild(el("p", { class: "hint" }, "No saved drafts yet."));
  } else {
    drafts.forEach(d => {
      const text = (d.hook ? d.hook + "\n\n" : "") + (d.body || "");
      container.appendChild(el("div", { class: "idea-card" }, [
        el("div", { class: "idea-meta" }, d.pillar || "(no pillar)"),
        el("pre", { class: "draft-text" }, text),
        el("button", { onclick: () => copyToClipboard(text) }, "Copy"),
        el("button", { class: "danger", onclick: () => { Store.deleteDraft(d.id); render(); } }, "Delete")
      ]));
    });
  }

  container.appendChild(el("h3", {}, "Export everything"));
  container.appendChild(el("div", { class: "form-row" }, [
    el("button", { class: "primary", onclick: () => downloadFile("content-os-export.json", JSON.stringify(Store.exportAll(), null, 2), "application/json") }, "Download JSON"),
    el("button", { class: "primary", onclick: () => downloadFile("content-os-export.md", toMarkdown(Store.exportAll()), "text/markdown") }, "Download Markdown"),
    el("button", { class: "primary", onclick: () => downloadFile("content-os-drafts.csv", toCSV(drafts), "text/csv") }, "Download CSV (drafts)")
  ]));

  return container;
}

function toMarkdown(data) {
  let md = `# Content OS export\n\n## Profile\n`;
  if (data.profile) {
    md += `- Niche: ${data.profile.niche || ""}\n- Audience: ${data.profile.audience || ""}\n- Offers: ${data.profile.offers || ""}\n- Voice: ${data.profile.voice || ""}\n- Pillars: ${(data.profile.pillars || []).join(", ")}\n\n`;
  }
  md += `## Drafts\n\n`;
  (data.drafts || []).forEach((d, i) => {
    md += `### ${i + 1}. ${d.pillar || "(no pillar)"}\n\n${d.hook ? d.hook + "\n\n" : ""}${d.body || ""}\n\n---\n\n`;
  });
  return md;
}

function toCSV(drafts) {
  const rows = [["pillar", "hook", "body", "status", "createdAt"]];
  drafts.forEach(d => rows.push([d.pillar || "", d.hook || "", (d.body || "").replace(/\n/g, " "), d.status || "", d.createdAt || ""]));
  return rows.map(r => r.map(csvEscape).join(",")).join("\n");
}
function csvEscape(v) { return `"${String(v).replace(/"/g, '""')}"`; }

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = el("a", { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => toast("Copied."));
}

// ---------- Settings ----------
function renderSettings() {
  const container = el("div", { class: "panel" });
  container.appendChild(el("h2", {}, "Settings"));
  container.appendChild(el("p", { class: "hint" },
    "Bring your own API key. It is stored only in this browser's localStorage and is sent only directly to the provider you choose when you click Generate. It never passes through any server of ours — this app has no backend."));

  const settings = Store.getSettings();
  const providerSelect = el("select", {}, [
    el("option", { value: "anthropic", selected: settings.provider === "anthropic" ? "selected" : null }, "Anthropic (Claude)"),
    el("option", { value: "openai", selected: settings.provider === "openai" ? "selected" : null }, "OpenAI (GPT)")
  ]);
  const keyInput = el("input", { type: "password", value: settings.apiKey || "", placeholder: "sk-... or your Anthropic key" });
  const modelInput = el("input", { type: "text", value: settings.model || "", placeholder: "optional — defaults to a sensible model" });

  container.appendChild(labeledWrap("Provider", providerSelect));
  container.appendChild(labeledWrap("API key", keyInput));
  container.appendChild(labeledWrap("Model override (optional)", modelInput));

  container.appendChild(el("button", {
    class: "primary",
    onclick: () => {
      Store.saveSettings({ provider: providerSelect.value, apiKey: keyInput.value, model: modelInput.value });
      toast("Settings saved.");
    }
  }, "Save settings"));

  container.appendChild(el("h3", {}, "Reset"));
  container.appendChild(el("button", {
    class: "danger",
    onclick: () => {
      if (confirm("This clears ALL local data (profile, ideas, drafts, plan, settings). Continue?")) {
        localStorage.clear();
        render();
      }
    }
  }, "Clear all local data"));

  return container;
}

// ---------- small helpers ----------
function inputField(label, value, placeholder) {
  const input = el("input", { type: "text", value: value || "", placeholder: placeholder || "" });
  return { wrap: labeledWrap(label, input), input };
}
function textareaField(label, value, placeholder) {
  const input = el("textarea", { rows: "3", placeholder: placeholder || "" }, value || "");
  return { wrap: labeledWrap(label, input), input };
}
function labeledWrap(label, inputEl) {
  return el("label", { class: "field" }, [el("span", {}, label), inputEl]);
}

function toast(msg) {
  const t = el("div", { class: "toast" }, msg);
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2000);
}

document.addEventListener("DOMContentLoaded", render);
