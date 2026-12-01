// Content OS — main app logic. Vanilla JS, no build step, no backend.

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const RECYCLE_DAYS = 28; // ~4 weeks — flag posts older than this for recycling

// ---- Weekly post-type rhythm (Growth / Authority / Meme / Sales / Personal) ----
// The cycle is 7 days long and "Day 1" falls on the weekday chosen in Setup.
function getCycleStartIndex(profile) {
  const idx = WEEKDAYS.indexOf((profile && profile.cycleStartDay) || DEFAULT_CYCLE_START);
  return idx < 0 ? WEEKDAYS.indexOf(DEFAULT_CYCLE_START) : idx;
}

// weekdayIndex: 0 = Mon ... 6 = Sun. Returns { day: 1-7, type: post type id }.
function cycleSlotForWeekday(profile, weekdayIndex) {
  const pos = (weekdayIndex - getCycleStartIndex(profile) + 7) % 7;
  return { day: pos + 1, type: getWeeklyTemplate(profile)[pos] };
}

function todayCycleSlot(profile) {
  const weekdayIndex = (new Date().getDay() + 6) % 7; // JS: 0 = Sun -> our 0 = Mon
  return cycleSlotForWeekday(profile, weekdayIndex);
}

// The three pinned follow-up comments, each with its own Copy button.
function renderPinnedComments(pinned) {
  const box = el("div", { class: "pinned-box" }, [
    el("div", { class: "idea-meta" }, "📌 Pinned follow-up comments (post these yourself after publishing)")
  ]);
  pinned.forEach((c, i) => {
    box.appendChild(el("div", { class: "pinned-item" }, [
      el("div", { class: "pinned-text" }, c),
      el("button", { class: "secondary", onclick: () => copyToClipboard(c) }, "Copy " + (i + 1))
    ]));
  });
  return box;
}

let state = {
  tab: "dashboard"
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
  const shell = el("div", { class: "shell" });
  shell.appendChild(renderNav());
  const main = el("main", { class: "main" });
  main.appendChild(renderTab());
  shell.appendChild(main);
  root.appendChild(shell);
}

// Sidebar nav, grouped the way a "Content" section usually reads in this
// kind of tool: Setup on its own, the four content-creation screens grouped
// together, then planning/export, then settings.
function renderNav() {
  const groups = [
    { items: [["dashboard", "📊", "Dashboard"], ["setup", "⚙️", "Setup"]] },
    { label: "Content", items: [
      ["writing", "✍️", "Writing Post"],
      ["plan", "🧭", "Topic & Hook Generator"],
      ["hookgen", "🪝", "Hook Generator"],
      ["ideas", "💡", "Idea Bank"],
      ["drafts", "📝", "Post Draft"]
    ] },
    { items: [["planner", "🗓️", "Batch Planner"], ["export", "📤", "Export"]] },
    { items: [["settings", "🔧", "Settings"]] }
  ];

  const tabsWrap = el("div", { class: "tabs" });
  groups.forEach(g => {
    if (g.label) tabsWrap.appendChild(el("div", { class: "nav-section-label" }, g.label));
    g.items.forEach(([id, icon, label]) => {
      tabsWrap.appendChild(el("button", {
        class: "tab" + (state.tab === id ? " active" : ""),
        onclick: () => setTab(id)
      }, [el("span", { class: "tab-icon" }, icon), el("span", {}, label)]));
    });
  });

  return el("nav", { class: "nav" }, [
    el("div", { class: "nav-inner" }, [
      el("div", { class: "brand" }, "📋 Content OS"),
      tabsWrap
    ])
  ]);
}

function renderTab() {
  switch (state.tab) {
    case "dashboard": return renderDashboard();
    case "setup": return renderSetup();
    case "writing": return renderWriting();
    case "plan": return renderContentPlan();
    case "hookgen": return renderHookGenerator();
    case "ideas": return renderIdeas();
    case "drafts": return renderDrafts();
    case "planner": return renderPlanner();
    case "export": return renderExport();
    case "settings": return renderSettings();
    default: return el("div");
  }
}

// ---------- Dashboard (landing page: greeting, quick actions, local stats, pipeline) ----------
function renderDashboard() {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const profile = Store.getProfile() || {};
  const ideas = Store.getIdeas();
  const drafts = Store.getDrafts();
  const plan = Store.getPlan();
  const pillarCount = (profile.pillars || []).length;
  const scheduledCount = Object.keys(plan || {}).length;

  const container = el("div", {}, [
    el("div", { class: "page-header" }, [
      el("h1", {}, `${greeting}!`),
      el("p", { class: "hint" }, "Here's what's happening with your content.")
    ])
  ]);

  // Quick actions — the things you'd actually do next, each one a click away.
  const actions = [
    { icon: "✍️", title: "Write a post", sub: "Turn an idea into a post", tab: "writing" },
    { icon: "🧭", title: "Find a topic", sub: "Topics and hooks that land", tab: "plan" },
    { icon: "🪝", title: "Generate hooks", sub: "Rewrite an opening line", tab: "hookgen" },
    { icon: "💡", title: "Log an idea", sub: "Capture it before you lose it", tab: "ideas" }
  ];
  const actionGrid = el("div", { class: "action-grid" });
  actions.forEach(a => {
    actionGrid.appendChild(el("button", { class: "action-card", onclick: () => setTab(a.tab) }, [
      el("div", { class: "action-icon" }, a.icon),
      el("div", {}, [
        el("div", { class: "action-title" }, a.title),
        el("div", { class: "action-sub" }, a.sub)
      ])
    ]));
  });
  container.appendChild(actionGrid);

  // Today's slot in the weekly rhythm, so "what do I post today?" has an answer.
  const todaySlot = todayCycleSlot(profile);
  const todayType = postTypeById(todaySlot.type);
  container.appendChild(el("div", { class: "callout" }, [
    el("div", {}, [
      el("div", { class: "callout-title" }, `Today is Day ${todaySlot.day} of 7: ${todayType.label} post`),
      el("div", { class: "hint" }, todayType.goal)
    ]),
    el("button", { class: "primary", onclick: () => { state.writingType = todaySlot.type; setTab("writing"); } }, "Write today's post")
  ]));

  if (!profile.niche) {
    container.appendChild(el("div", { class: "callout" }, [
      el("div", {}, [
        el("div", { class: "callout-title" }, "Finish your Setup"),
        el("div", { class: "hint" }, "Add your niche and content pillars so every generated post actually sounds like you.")
      ]),
      el("button", { class: "primary", onclick: () => setTab("setup") }, "Go to Setup")
    ]));
  }

  // Local stats — real counts from this browser's data, not fake analytics
  // we have no way to measure without a LinkedIn connection.
  const stats = [
    { icon: "💡", label: "Ideas in bank", value: ideas.length },
    { icon: "📝", label: "Drafts ready", value: drafts.length },
    { icon: "🗓️", label: "Posts scheduled", value: scheduledCount },
    { icon: "🧱", label: "Content pillars", value: pillarCount }
  ];
  const statGrid = el("div", { class: "stat-grid" });
  stats.forEach(s => {
    statGrid.appendChild(el("div", { class: "stat-card" }, [
      el("div", { class: "stat-top" }, [el("span", { class: "stat-icon" }, s.icon), el("span", {}, s.label)]),
      el("div", { class: "stat-value" }, String(s.value))
    ]));
  });
  container.appendChild(statGrid);

  // Content Pipeline — pick up where you left off, mirrors Post Draft's data.
  const dashGrid = el("div", { class: "dash-grid" });
  const pipelinePanel = el("div", { class: "panel" }, [
    el("div", { class: "panel-head-row" }, [
      el("div", {}, [
        el("h3", { style: "margin-top:0" }, "Content Pipeline"),
        el("p", { class: "hint" }, "Pick up where you left off on your drafts.")
      ]),
      el("button", { class: "secondary", onclick: () => setTab("drafts") }, "View All")
    ])
  ]);
  const draftDrafts = drafts.filter(d => d.status === "draft").slice(0, 3);
  if (!draftDrafts.length) {
    pipelinePanel.appendChild(el("div", { class: "empty-state" }, [
      el("div", { class: "empty-icon" }, "📝"),
      el("div", { class: "empty-title" }, "No drafts yet"),
      el("div", { class: "hint" }, "Posts you generate show up here."),
      el("button", { class: "primary", onclick: () => setTab("writing") }, "+ Write a post")
    ]));
  } else {
    const list = el("div", { class: "idea-list" });
    draftDrafts.forEach(d => {
      list.appendChild(el("div", { class: "idea-card" }, [
        el("div", { class: "idea-meta" }, `${d.pillar || "No pillar"}${d.hook ? " · " + d.hook : ""}`),
        el("div", { class: "idea-text" }, truncate(d.body || "", 160))
      ]));
    });
    pipelinePanel.appendChild(list);
  }
  dashGrid.appendChild(pipelinePanel);

  const tipPanel = el("div", { class: "panel tip-panel" }, [
    el("h3", { style: "margin-top:0" }, "Tip"),
    el("p", { class: "hint" }, "Got an old post that didn't do much? Paste it into the Hook Generator and get 9 alternate openings in different patterns — same facts, a sharper first line."),
    el("button", { class: "secondary", onclick: () => setTab("hookgen") }, "Try Hook Generator →")
  ]);
  dashGrid.appendChild(tipPanel);

  container.appendChild(dashGrid);
  return container;
}

// ---------- Writing Post (quick, ad-hoc: topic -> post, no saved idea needed) ----------
function renderWriting() {
  const container = el("div", { class: "panel" });
  container.appendChild(el("h2", {}, "Writing Post"));
  container.appendChild(el("p", { class: "hint" },
    "Generate a ready-to-paste LinkedIn post straight from a topic — you don't need to log it in the Idea Bank first. " +
    "(For an idea you've already saved, use Idea Bank's \"Generate post now\" instead.)"));

  const profile = Store.getProfile() || { pillars: [] };
  const topicInput = el("textarea", { rows: "4", placeholder: "Enter your topic or idea..." });
  const pillarSelect = el("select", {},
    [el("option", { value: "" }, "— pillar (optional) —")]
      .concat((profile.pillars || []).map(p => el("option", { value: p }, p)))
  );

  const typeSelect = el("select", {},
    [el("option", { value: "" }, "— post type (optional) —")]
      .concat(POST_TYPES.map(t => el("option", { value: t.id }, t.label)))
  );
  typeSelect.value = state.writingType || "";

  const previewSlot = el("div", {}, el("p", { class: "hint" }, "Generate a post to see the preview here."));

  const left = el("div", { class: "writing-col" }, [
    labeledWrap("Topic", topicInput),
    labeledWrap("Pillar (optional)", pillarSelect),
    labeledWrap("Post type (the goal of this post)", typeSelect)
  ]);
  const right = el("div", { class: "writing-col" }, [
    el("h3", { style: "margin-top:0" }, "Post Preview"),
    previewSlot
  ]);

  const genBtn = el("button", {
    class: "primary",
    onclick: async () => {
      if (!topicInput.value.trim()) { toast("Write a topic first."); return; }
      genBtn.disabled = true;
      previewSlot.innerHTML = "";
      previewSlot.appendChild(el("p", { class: "hint" }, "Generating..."));
      try {
        const pseudoIdea = { text: topicInput.value.trim(), pillar: pillarSelect.value, source: "writing_post", postType: typeSelect.value };
        state.writingType = typeSelect.value;
        const raw = await generateWithAI(buildFullPostPrompt(pseudoIdea));
        const { pattern, post, pinned } = splitFullPostResponse(raw);
        // Save immediately, same convention as Idea Bank's quick-generate —
        // a reload or tab switch should never lose a generated post.
        const saved = Store.addDraft({ ideaId: null, pillar: pseudoIdea.pillar, postType: pseudoIdea.postType, pinnedComments: pinned, hook: pattern ? `[${pattern}]` : "", body: post, status: "draft" });
        previewSlot.innerHTML = "";
        if (pattern) previewSlot.appendChild(el("div", { class: "idea-meta" }, "Hook pattern used: " + pattern));
        previewSlot.appendChild(el("div", { class: "idea-meta" }, "✓ Saved to Drafts automatically"));
        previewSlot.appendChild(renderLinkedInPreview(post));
        if (pinned.length) previewSlot.appendChild(renderPinnedComments(pinned));
        previewSlot.appendChild(el("div", { class: "idea-actions" }, [
          el("button", { onclick: () => copyToClipboard(post) }, "Copy"),
          el("button", { class: "secondary", onclick: () => { setTab("export"); render(); } }, "Go to Export →"),
          el("button", { class: "danger", onclick: () => {
            Store.deleteDraft(saved.id);
            previewSlot.innerHTML = "";
            previewSlot.appendChild(el("p", { class: "hint" }, "Generate a post to see the preview here."));
            toast("Removed — generate again any time.");
          } }, "Not this one, remove")
        ]));
      } catch (err) {
        previewSlot.innerHTML = "";
        previewSlot.appendChild(el("p", { class: "hint" }, aiErrorText(err)));
      } finally {
        genBtn.disabled = false;
      }
    }
  }, "⚡ Generate Post");
  left.appendChild(genBtn);

  container.appendChild(el("div", { class: "writing-grid" }, [left, right]));
  return container;
}

// ---------- Hook Generator (paste an existing post, get alternate opening hooks) ----------
function renderHookGenerator() {
  const container = el("div", { class: "panel" });
  container.appendChild(el("h2", {}, "Hook Generator"));
  container.appendChild(el("p", { class: "hint" },
    "Paste a post you've already written (or a rough draft) and get alternate opening hooks in different " +
    "patterns — only the first 1-3 lines change, the rest of your content and facts stay as you wrote them."));

  const contentInput = el("textarea", { rows: "8", placeholder: "Paste your LinkedIn post content here..." });
  const charCount = el("div", { class: "hint" }, "0 characters");
  contentInput.addEventListener("input", () => {
    charCount.textContent = `${contentInput.value.length} characters`;
  });

  const patternChecks = HOOK_PATTERNS.map(p => {
    const checkbox = el("input", { type: "checkbox", checked: "checked" });
    const row = el("label", { class: "hook-style-row" }, [checkbox, " ", p.label]);
    return { id: p.id, checkbox, row };
  });
  const stylesSection = el("div", { class: "section" }, [
    el("h3", {}, "Hook styles"),
    ...patternChecks.map(p => p.row)
  ]);

  const resultsSlot = el("div", {});

  const genBtn = el("button", {
    class: "primary",
    onclick: async () => {
      const text = contentInput.value.trim();
      if (!text) { toast("Paste some post content first."); return; }
      const chosenIds = patternChecks.filter(p => p.checkbox.checked).map(p => p.id);
      if (!chosenIds.length) { toast("Pick at least one hook style."); return; }
      genBtn.disabled = true;
      resultsSlot.innerHTML = "";
      resultsSlot.appendChild(el("p", { class: "hint" }, "Generating..."));
      try {
        const raw = await generateWithAI(buildHookRewritePrompt(text, chosenIds));
        renderHookResults(raw);
      } catch (err) {
        resultsSlot.innerHTML = "";
        resultsSlot.appendChild(el("p", { class: "hint" }, aiErrorText(err)));
      } finally {
        genBtn.disabled = false;
      }
    }
  }, "⚡ Generate Hooks");

  function renderHookResults(raw) {
    resultsSlot.innerHTML = "";
    // Parse "[Pattern name]\nhook text" blocks separated by blank lines.
    const blocks = raw.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
    if (!blocks.length) {
      resultsSlot.appendChild(el("p", { class: "hint" }, raw));
      return;
    }
    blocks.forEach(block => {
      const lines = block.split("\n").map(l => l.trim()).filter(Boolean);
      const label = (lines[0] || "").replace(/^\[|\]$/g, "");
      const hookText = lines.slice(1).join("\n");
      if (!hookText) return;
      const card = el("div", { class: "idea-card" }, [
        el("div", { class: "idea-meta" }, label),
        el("p", {}, hookText),
        el("div", { class: "idea-actions" }, [
          el("button", { onclick: () => copyToClipboard(hookText) }, "Copy"),
          el("button", { class: "secondary", onclick: () => {
            contentInput.value = hookText + "\n\n" + text.replace(/^.*\n?/, "").trim();
            toast("Swapped into the draft above — edit as needed.");
          } }, "Use this hook")
        ])
      ]);
      resultsSlot.appendChild(card);
    });
  }

  container.appendChild(labeledWrap("Your content", contentInput));
  container.appendChild(charCount);
  container.appendChild(stylesSection);
  container.appendChild(genBtn);
  container.appendChild(resultsSlot);
  return container;
}

// ---------- 1. Setup ----------
function renderSetup() {
  const profile = Store.getProfile() || { niche: "", audience: "", offers: "", voice: "", pillars: [], coreSkill: "", targetMarket: "", problemSolved: "", bodyFramework: "practical" };
  const container = el("div", { class: "panel" });

  container.appendChild(el("h2", {}, "Setup your content foundation"));
  container.appendChild(el("p", { class: "hint" },
    "This is niche-agnostic — fill it in for whatever you do (freelancer, coach, agency, creator). Everything downstream (plan, hooks, drafts, planner) uses what you set here."));

  container.appendChild(el("button", {
    class: "secondary",
    onclick: () => { loadDevMamunPreset(); }
  }, "Load Dev Mamun preset (quick-start for Mamun's own brand)"));

  const smpvSection = el("div", { class: "section" });
  smpvSection.appendChild(el("h3", {}, "SMPV positioning"));
  smpvSection.appendChild(el("p", { class: "hint" }, SMPV_FRAMEWORK.note));
  const coreSkill = inputField(SMPV_FRAMEWORK.fields[0].label, profile.coreSkill, SMPV_FRAMEWORK.fields[0].hint);
  const targetMarket = inputField(SMPV_FRAMEWORK.fields[1].label, profile.targetMarket, SMPV_FRAMEWORK.fields[1].hint);
  const problemSolved = inputField(SMPV_FRAMEWORK.fields[2].label, profile.problemSolved, SMPV_FRAMEWORK.fields[2].hint);
  autosaveField("coreSkill", coreSkill.input);
  autosaveField("targetMarket", targetMarket.input);
  autosaveField("problemSolved", problemSolved.input);
  smpvSection.appendChild(coreSkill.wrap);
  smpvSection.appendChild(targetMarket.wrap);
  smpvSection.appendChild(problemSolved.wrap);
  container.appendChild(smpvSection);

  const detailsSection = el("div", { class: "section" });
  detailsSection.appendChild(el("h3", {}, "Core details"));
  const niche = inputField("Niche / what you do (short label)", profile.niche, "e.g. WordPress speed optimization for coaches");
  const audience = textareaField("Audience / ICP — who exactly are you writing for? (the buyer)", profile.audience,
    "e.g. Established but overworked coaches who already have clients but lose leads to slow follow-up.");
  detailsSection.appendChild(el("p", { class: "hint" },
    `${AUDIENCE_LAYERS.ifp.label}: ${AUDIENCE_LAYERS.ifp.detail}`));
  const offers = textareaField("What you offer (your ladder, free to paid)", profile.offers,
    "e.g. Free audit -> Speed fix ($500) -> Full system ($2500) -> Monthly care ($200/mo)");
  const voice = inputField("Brand voice (a few words)", profile.voice, "e.g. conversational, honest, no hype");

  const bodyFrameworkSelect = el("select", {
    onchange: (e) => {
      const p = Store.getProfile() || {};
      p.bodyFramework = e.target.value;
      Store.saveProfile(p);
    }
  }, BODY_FRAMEWORKS.map(f => el("option", {
    value: f.id, selected: (profile.bodyFramework || "practical") === f.id ? "selected" : null
  }, f.label)));

  // Autosave each field on every keystroke so that an unrelated re-render
  // (e.g. clicking a pillar chip) never discards text the user already typed.
  autosaveField("niche", niche.input);
  autosaveField("audience", audience.input);
  autosaveField("offers", offers.input);
  autosaveField("voice", voice.input);

  detailsSection.appendChild(niche.wrap);
  detailsSection.appendChild(audience.wrap);
  detailsSection.appendChild(offers.wrap);
  detailsSection.appendChild(voice.wrap);
  detailsSection.appendChild(labeledWrap("Body framework (how the AI writes the body of each post)", bodyFrameworkSelect));
  container.appendChild(detailsSection);

  const storySection = el("div", { class: "section" });
  storySection.appendChild(el("h3", {}, "Your story (optional)"));
  storySection.appendChild(el("p", { class: "hint" },
    "A personal before/after narrative builds credibility and gives the AI a true story to draw on, instead of inventing one. All optional."));
  const storyPast = textareaField("Where were you 3-5 years ago?", profile.storyPast,
    "e.g. Freelancing on Fiverr with random small gigs, no clear niche.");
  const storyTurningPoint = textareaField("What was your 'rock bottom' or turning point?", profile.storyTurningPoint,
    "e.g. Realized clients kept losing leads because of slow sites and no follow-up, so I specialized in fixing exactly that.");
  const storyChange = textareaField("What did you do to change or improve?", profile.storyChange,
    "e.g. Learned FlyingPress speed optimization and GoHighLevel automation, narrowed to coaches and consultants.");
  const storyNow = textareaField("Where are you now? (the transformation)", profile.storyNow,
    "e.g. Built 100+ websites, teaching a free Elementor course, running my own agency work.");
  const storyLesson = textareaField("What do you wish you'd known 5-10 years ago?", profile.storyLesson,
    "e.g. Pick one narrow niche early instead of trying to serve everyone.");
  autosaveField("storyPast", storyPast.input);
  autosaveField("storyTurningPoint", storyTurningPoint.input);
  autosaveField("storyChange", storyChange.input);
  autosaveField("storyNow", storyNow.input);
  autosaveField("storyLesson", storyLesson.input);
  storySection.appendChild(storyPast.wrap);
  storySection.appendChild(storyTurningPoint.wrap);
  storySection.appendChild(storyChange.wrap);
  storySection.appendChild(storyNow.wrap);
  storySection.appendChild(storyLesson.wrap);
  container.appendChild(storySection);

  const previewSection = el("div", { class: "section" });
  previewSection.appendChild(el("h3", {}, "LinkedIn preview details"));
  previewSection.appendChild(el("p", { class: "hint" },
    "Used only to show you a mock-up of how a generated post will look on LinkedIn (Writing Post / Idea Bank / Post Draft). Nothing here is ever sent anywhere."));
  const displayName = inputField("Your name (as it appears on LinkedIn)", profile.displayName, "e.g. Md Al Mamun");
  const headline = inputField("Your LinkedIn headline", profile.headline, "e.g. WordPress + GoHighLevel systems for coaches");
  autosaveField("displayName", displayName.input);
  autosaveField("headline", headline.input);
  previewSection.appendChild(displayName.wrap);
  previewSection.appendChild(headline.wrap);
  container.appendChild(previewSection);

  const rhythmSection = el("div", { class: "section" });
  rhythmSection.appendChild(el("h3", {}, "Weekly post rhythm"));
  rhythmSection.appendChild(el("p", { class: "hint" },
    "The goal of each day's post, repeated every week. Growth reaches new people, Authority teaches one thing completely, " +
    "Meme is a light Growth post, Sales asks for the next step, Personal builds trust. Pillars are the topics; this is the goal. " +
    "Day 1 falls on the weekday you pick."));
  const rhythmGrid = el("div", { class: "form-row" });
  getWeeklyTemplate(profile).forEach((typeId, i) => {
    const sel = el("select", {
      onchange: (e) => {
        const p = Store.getProfile() || {};
        const t = getWeeklyTemplate(p);
        t[i] = e.target.value;
        p.weeklyTemplate = t;
        Store.saveProfile(p);
      }
    }, POST_TYPES.map(t => el("option", { value: t.id, selected: t.id === typeId ? "selected" : null }, t.label)));
    rhythmGrid.appendChild(labeledWrap("Day " + (i + 1), sel));
  });
  rhythmSection.appendChild(rhythmGrid);
  const cycleSelect = el("select", {
    onchange: (e) => {
      const p = Store.getProfile() || {};
      p.cycleStartDay = e.target.value;
      Store.saveProfile(p);
    }
  }, WEEKDAYS.map(d => el("option", { value: d, selected: d === WEEKDAYS[getCycleStartIndex(profile)] ? "selected" : null }, d)));
  rhythmSection.appendChild(labeledWrap("Day 1 of the cycle is a", cycleSelect));
  container.appendChild(rhythmSection);

  const pillarsSection = el("div", { class: "section" });
  pillarsSection.appendChild(el("h3", {}, "Content pillars (3-4)"));
  pillarsSection.appendChild(el("p", { class: "hint" }, "Suggestions, click to add: "));
  const suggestWrap = el("div", { class: "chips" },
    DEFAULT_PILLAR_SUGGESTIONS.map(s => el("button", {
      class: "chip",
      onclick: () => { addPillarTag(s); }
    }, s))
  );
  pillarsSection.appendChild(suggestWrap);

  const pillarListId = "pillar-list";
  const pillarList = el("div", { id: pillarListId, class: "pillar-list" });
  (profile.pillars || []).forEach((p, i) => pillarList.appendChild(pillarTagEl(p, i)));
  pillarsSection.appendChild(pillarList);

  const customPillarInput = el("input", { type: "text", placeholder: "Add a custom pillar and press Enter",
    onkeydown: (e) => {
      if (e.key === "Enter" && e.target.value.trim()) {
        addPillarTag(e.target.value.trim());
        e.target.value = "";
      }
    }
  });
  pillarsSection.appendChild(customPillarInput);
  container.appendChild(pillarsSection);

  const saveSection = el("div", { class: "section" });
  saveSection.appendChild(el("button", {
    class: "primary",
    onclick: () => {
      const current = Store.getProfile() || {};
      const updated = {
        ...current,
        niche: niche.input.value,
        audience: audience.input.value,
        offers: offers.input.value,
        voice: voice.input.value,
        coreSkill: coreSkill.input.value,
        targetMarket: targetMarket.input.value,
        problemSolved: problemSolved.input.value,
        bodyFramework: bodyFrameworkSelect.value,
        storyPast: storyPast.input.value,
        storyTurningPoint: storyTurningPoint.input.value,
        storyChange: storyChange.input.value,
        storyNow: storyNow.input.value,
        storyLesson: storyLesson.input.value,
        pillars: current.pillars || []
      };
      Store.saveProfile(updated);
      toast("Saved.");
    }
  }, "Save setup"));
  container.appendChild(saveSection);

  const methodologyBox = el("details", { class: "methodology-box" });
  methodologyBox.appendChild(el("summary", {}, "The 6-step methodology this tool follows"));
  const steps = el("ol", { class: "methodology" });
  METHODOLOGY_STEPS.forEach(s => steps.appendChild(el("li", {}, [el("strong", {}, s.name + ". "), s.detail])));
  methodologyBox.appendChild(steps);
  container.appendChild(methodologyBox);

  return container;
}

// A ready-made example profile so the tool is immediately usable, not just
// a blank template. Anyone forking this can delete/replace this function —
// the rest of the app is fully niche-agnostic and doesn't depend on it.
function loadDevMamunPreset() {
  Store.saveProfile({
    niche: "WordPress speed optimization & GoHighLevel automation for coaches",
    coreSkill: "Websites that book calls + follow-up automation (WordPress + GoHighLevel)",
    targetMarket: "Coaches and consultants",
    problemSolved: "Their website doesn't convert visitors into booked calls, and leads go cold because follow-up is manual",
    audience: "Established but overworked coaches who already have some demand but lose leads to a slow, underperforming site and manual follow-up.",
    offers: "Free 5-min video audit -> Speed & Booking Fix ($500-900) -> Coach Client System ($2,500-5,000) -> Growth Care ($150-400/mo)",
    voice: "conversational, honest, no hype, no guru talk",
    bodyFramework: "practical",
    pillars: [
      "ICP problems & awareness (website/follow-up pain points)",
      "Website & funnel education (how-to)",
      "Automation & efficiency (time saved, no-shows, follow-up)",
      "Case studies & personal stories"
    ]
  });
  render();
  toast("Loaded.");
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

// ---------- 1b. Topic & Hook Generator (bulk idea generation, up to a year ahead) ----------
function renderContentPlan() {
  const container = el("div", { class: "panel" });
  container.appendChild(el("h2", {}, "Topic & Hook Generator"));
  container.appendChild(el("p", { class: "hint" },
    "Generate days, weeks, or up to a year of post ideas in one go, rotated across your pillars. " +
    "This generates IDEAS + a suggested hook pattern only — not full posts — so it's fast and cheap. " +
    "Review the list, then approve to drop them straight into the Idea Bank. " +
    "Switch to \"Days\" and set it to 1 if you just want a single idea ready right now."));

  const profile = Store.getProfile() || {};
  if (!profile.pillars || !profile.pillars.length) {
    container.appendChild(el("p", { class: "hint" }, "Set your pillars in Setup first."));
    return container;
  }

  let unit = "week"; // "week" | "day"
  const unitSelect = el("select", {
    onchange: (e) => {
      unit = e.target.value;
      countInput.value = unit === "day" ? "1" : "12";
      countInput.placeholder = unit === "day" ? "days (e.g. 1, 7, 30)" : "weeks (e.g. 12, 26, 52)";
      countLabel.textContent = unit === "day" ? "Days to plan (up to 365)" : "Weeks to plan (up to 52)";
      perUnitLabel.textContent = unit === "day" ? "Ideas per day" : "Ideas per week";
      perUnitInput.value = unit === "day" ? "1" : "5";
    }
  }, [
    el("option", { value: "week" }, "Weeks"),
    el("option", { value: "day" }, "Days")
  ]);

  const countInput = el("input", { type: "text", value: "12", placeholder: "weeks (e.g. 12, 26, 52)" });
  const perUnitInput = el("input", { type: "text", value: "5", placeholder: "ideas per week" });
  const countLabel = el("span", {}, "Weeks to plan (up to 52)");
  const perUnitLabel = el("span", {}, "Ideas per week");

  // Two ways to plan: follow the weekly post-type rhythm from Setup (default),
  // or the older "free" mode that only rotates pillars.
  let mode = "template"; // "template" | "free"
  const modeSelect = el("select", {
    onchange: (e) => { mode = e.target.value; applyMode(); }
  }, [
    el("option", { value: "template" }, "My weekly rhythm (7 post types per week)"),
    el("option", { value: "free" }, "Free (just rotate my pillars)")
  ]);
  const unitWrap = labeledWrap("Plan by", unitSelect);
  const perUnitWrap = el("div", { class: "field" }, [perUnitLabel, perUnitInput]);
  const templateNote = el("p", { class: "hint" },
    "Types per day: " + getWeeklyTemplate(profile).map((id, i) => `Day ${i + 1} ${postTypeLabel(id)}`).join(" · ") +
    ". Change this in Setup. The post type of each day is fixed by the app, the AI only writes the idea.");

  container.appendChild(el("div", { class: "form-row" }, [
    labeledWrap("Plan mode", modeSelect),
    unitWrap,
    el("div", { class: "field" }, [countLabel, countInput]),
    perUnitWrap
  ]));
  container.appendChild(templateNote);

  function applyMode() {
    const tpl = mode === "template";
    unitWrap.style.display = tpl ? "none" : "";
    perUnitWrap.style.display = tpl ? "none" : "";
    templateNote.style.display = tpl ? "" : "none";
    if (tpl) {
      unit = "week";
      unitSelect.value = "week";
      countLabel.textContent = "Weeks to plan (1 to 8, 7 posts each)";
      countInput.placeholder = "weeks (e.g. 4)";
      countInput.value = "4";
    } else {
      countLabel.textContent = unit === "day" ? "Days to plan (up to 365)" : "Weeks to plan (up to 52)";
      countInput.value = unit === "day" ? "1" : "12";
      perUnitLabel.textContent = unit === "day" ? "Ideas per day" : "Ideas per week";
      perUnitInput.value = unit === "day" ? "1" : "5";
    }
  }
  applyMode();

  const output = el("div", { class: "ai-output" }, "Nothing generated yet.");
  let parsedRows = [];

  // Restore a not-yet-approved batch from a previous page load, so a reload
  // (or closing the tab before clicking Approve) never silently loses it.
  const savedPreview = Store.getPlanPreview();
  if (savedPreview && savedPreview.rows && savedPreview.rows.length) {
    mode = savedPreview.mode === "template" ? "template" : "free";
    modeSelect.value = mode;
    applyMode();
    unit = savedPreview.unit || "week";
    unitSelect.value = unit;
    countInput.value = String(savedPreview.count || (unit === "day" ? 1 : 12));
    perUnitInput.value = String(savedPreview.perUnit || (unit === "day" ? 1 : 5));
    countLabel.textContent = unit === "day" ? "Days to plan (up to 365)" : "Weeks to plan (up to 52)";
    perUnitLabel.textContent = unit === "day" ? "Ideas per day" : "Ideas per week";
    parsedRows = savedPreview.rows;
  }

  const genPlanBtn = el("button", {
    class: "primary",
    onclick: async () => {
      const tpl = mode === "template";
      const maxCount = tpl ? 8 : (unit === "day" ? 365 : 52);
      const count = Math.max(1, Math.min(maxCount, parseInt(countInput.value, 10) || 1));
      const perUnit = tpl ? 7 : Math.max(1, Math.min(10, parseInt(perUnitInput.value, 10) || 1));
      if (count * perUnit > 260) { output.textContent = "That's too many at once — try a smaller range (max 260 ideas per generation)."; return; }
      genPlanBtn.disabled = true;
      output.textContent = "Generating plan...";
      try {
        if (tpl) {
          const result = await generateWithAI(buildTemplatePlanPrompt(profile, count, Store.getIdeas().slice(0, 40).map(i => i.text).filter(Boolean)), { maxTokens: 6000 });
          parsedRows = parseTemplatePlanRows(result, profile);
          previewMeta = { unit: "week", count, perUnit, mode: "template" };
          selected = new Set(parsedRows.map((_, i) => i));
          persistPreview();
        } else {
          const result = await generateWithAI(buildPlanPrompt(profile, count, perUnit, unit), { maxTokens: 8000 });
          parsedRows = parsePlanRows(result, unit);
          previewMeta = { unit, count, perUnit, mode: "free" };
          selected = new Set(parsedRows.map((_, i) => i));
          persistPreview();
        }
        renderPlanPreview();
      } catch (err) {
        output.textContent = aiErrorText(err);
      } finally {
        genPlanBtn.disabled = false;
      }
    }
  }, "Generate plan");
  container.appendChild(genPlanBtn);

  container.appendChild(output);

  let previewMeta = { unit: "week", count: 1, perUnit: 7, mode: "template" };
  let selected = new Set();

  function persistPreview() {
    if (parsedRows.length) Store.savePlanPreview({ rows: parsedRows, ...previewMeta });
    else Store.clearPlanPreview();
  }

  const approveBtn = el("button", {
    class: "secondary",
    style: "display:none",
    onclick: () => {
      const chosen = parsedRows.filter((_, i) => selected.has(i));
      if (!chosen.length) { toast("Tick at least one idea first."); return; }
      chosen.forEach(row => {
        Store.addIdea({
          text: row.idea,
          source: "plan",
          pillar: row.pillar,
          week: row.periodLabel,
          postType: row.postType || "",
          suggestedHook: row.hookPattern
        });
      });
      parsedRows = parsedRows.filter((_, i) => !selected.has(i));
      persistPreview();
      toast(`Added ${chosen.length} idea${chosen.length === 1 ? "" : "s"} to the Idea Bank.`);
      if (parsedRows.length) {
        selected = new Set(parsedRows.map((_, i) => i));
        renderPlanPreview();
      } else {
        approveBtn.style.display = "none";
        discardBtn.style.display = "none";
        output.textContent = "Added to Idea Bank. Generate another batch any time.";
      }
    }
  }, "Approve selected → add to Idea Bank");

  const discardBtn = el("button", {
    class: "danger",
    style: "display:none",
    onclick: () => {
      parsedRows = [];
      selected = new Set();
      Store.clearPlanPreview();
      approveBtn.style.display = "none";
      discardBtn.style.display = "none";
      output.textContent = "Batch discarded. Nothing was added to the Idea Bank.";
    }
  }, "Discard this batch");

  container.appendChild(el("div", { class: "idea-actions" }, [approveBtn, discardBtn]));

  if (parsedRows.length) {
    selected = new Set(parsedRows.map((_, i) => i));
    previewMeta = { unit, count: parseInt(countInput.value, 10) || 1, perUnit: parseInt(perUnitInput.value, 10) || 1, mode };
    renderPlanPreview();
    output.insertBefore(el("p", { class: "hint" }, "Restored from your last unapproved batch — tick what you want and approve, or generate a new one."), output.firstChild);
  }

  function updateApproveLabel() {
    approveBtn.textContent = `Approve selected (${selected.size} of ${parsedRows.length}) → add to Idea Bank`;
    approveBtn.disabled = selected.size === 0;
  }

  function renderPlanPreview() {
    if (!parsedRows.length) {
      output.textContent = "Couldn't parse the plan output. Raw response logged to console.";
      return;
    }
    output.innerHTML = "";
    const checks = [];
    const toolbar = el("div", { class: "idea-actions" }, [
      el("button", { class: "secondary", onclick: () => { selected = new Set(parsedRows.map((_, i) => i)); checks.forEach(c => { c.checked = true; }); updateApproveLabel(); } }, "Select all"),
      el("button", { class: "secondary", onclick: () => { selected = new Set(); checks.forEach(c => { c.checked = false; }); updateApproveLabel(); } }, "Select none")
    ]);
    output.appendChild(toolbar);
    const list = el("div");
    parsedRows.forEach((row, i) => {
      const cb = el("input", { type: "checkbox", class: "plan-row-check" });
      cb.checked = selected.has(i);
      cb.addEventListener("change", () => {
        if (cb.checked) selected.add(i); else selected.delete(i);
        updateApproveLabel();
      });
      checks.push(cb);
      list.appendChild(el("label", { class: "plan-row" }, [
        cb,
        el("div", {}, [
          el("div", { class: "idea-meta" },
            `${row.periodLabel}${row.postType ? " · " + postTypeLabel(row.postType) : ""} · ${row.pillar} · hook: ${row.hookPattern}`),
          el("div", { class: "idea-text" }, row.idea)
        ])
      ]));
    });
    output.appendChild(list);
    approveBtn.style.display = "inline-block";
    discardBtn.style.display = "inline-block";
    updateApproveLabel();
  }

  return container;
}

// Parses lines like: "Week 1 | Pillar name | Idea sentence | Hook pattern"
// or "Day 1 | Pillar name | Idea sentence | Hook pattern", depending on unit.
function parsePlanRows(text, unit) {
  const unitWord = unit === "day" ? "day" : "week";
  const re = new RegExp("^" + unitWord + "\\s*\\d+", "i");
  return text.split("\n")
    .map(line => line.trim())
    .filter(line => re.test(line))
    .map(line => {
      const parts = line.split("|").map(p => p.trim());
      if (parts.length < 4) return null;
      return { periodLabel: parts[0], pillar: parts[1], idea: parts[2], hookPattern: parts[3] };
    })
    .filter(Boolean);
}

// Parses lines like: "Week 2 | Day 5 | Pillar name | Idea sentence | Hook pattern".
// The post type is NOT read from the model's output: it comes from the weekly
// template by day number, so the rhythm can never drift.
function parseTemplatePlanRows(text, profile) {
  const template = getWeeklyTemplate(profile);
  return text.split("\n")
    .map(line => line.trim())
    .map(line => {
      const m = line.match(/^week\s*(\d+)\s*\|\s*day\s*(\d+)\s*\|(.*)$/i);
      if (!m) return null;
      const day = parseInt(m[2], 10);
      if (day < 1 || day > 7) return null;
      const parts = m[3].split("|").map(p => p.trim());
      if (parts.length < 3) return null;
      return {
        periodLabel: `Week ${m[1]} · Day ${day}`,
        postType: template[day - 1],
        pillar: parts[0],
        idea: parts[1],
        hookPattern: parts[2]
      };
    })
    .filter(Boolean);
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

  const typeSelect = el("select", {},
    [el("option", { value: "" }, "— post type (optional) —")]
      .concat(POST_TYPES.map(t => el("option", { value: t.id }, t.label)))
  );

  const ideaText = el("textarea", { rows: "3", placeholder: "What's the idea, in a sentence or two?" });

  container.appendChild(el("div", { class: "form-row" }, [
    labeledWrap("Source", sourceSelect),
    labeledWrap("Pillar", pillarSelect),
    labeledWrap("Post type", typeSelect)
  ]));
  container.appendChild(labeledWrap("Idea", ideaText));

  container.appendChild(el("button", {
    class: "primary",
    onclick: () => {
      if (!ideaText.value.trim()) return;
      Store.addIdea({
        text: ideaText.value.trim(),
        source: sourceSelect.value,
        pillar: pillarSelect.value,
        postType: typeSelect.value
      });
      render();
    }
  }, "Add idea"));

  container.appendChild(el("h3", {}, "Saved ideas"));
  const ideas = Store.getIdeas();
  if (!ideas.length) {
    container.appendChild(el("div", { class: "empty-state" }, [
      el("div", { class: "empty-icon" }, "💡"),
      el("div", { class: "empty-title" }, "No ideas yet"),
      el("div", { class: "hint" }, "Log one above the moment it happens.")
    ]));
  } else {
    const list = el("div", { class: "idea-list" });
    ideas.forEach(idea => list.appendChild(renderIdeaCard(idea)));
    container.appendChild(list);
  }
  return container;
}

// One idea card: metadata, the idea text, and the fast "generate the whole
// post right here, right now" path, plus the slower manual hooks/drafts path.
function renderIdeaCard(idea) {
  const resultBox = el("div", { class: "ai-output", style: "display:none" });
  const genBtn = el("button", {
    class: "primary",
    onclick: async () => {
      genBtn.disabled = true;
      resultBox.style.display = "block";
      const startedAt = Date.now();
      const tick = () => { resultBox.textContent = `Generating... ${Math.round((Date.now() - startedAt) / 1000)}s (a thinking model can take 1-2 minutes)`; };
      tick();
      const ticker = setInterval(tick, 1000);
      try {
        const raw = await generateWithAI(buildFullPostPrompt(idea));
        clearInterval(ticker);
        const { pattern, post, pinned } = splitFullPostResponse(raw);
        if (!post.trim()) throw new Error("The AI answered, but the post text was empty after reading it. Click generate again.");
        // Save immediately — don't wait for a manual click — so a reload,
        // a tab switch, or closing the browser never loses a generated post.
        const saved = Store.addDraft({ ideaId: idea.id, pillar: idea.pillar || "", postType: idea.postType || "", pinnedComments: pinned, hook: pattern ? `[${pattern}]` : "", body: post, status: "draft" });
        resultBox.innerHTML = "";
        if (pattern) resultBox.appendChild(el("div", { class: "idea-meta" }, "Hook pattern used: " + pattern));
        resultBox.appendChild(el("div", { class: "idea-meta" }, "✓ Saved to Drafts automatically"));
        resultBox.appendChild(el("pre", { class: "draft-text" }, post));
        resultBox.appendChild(renderLinkedInPreview(post));
        if (pinned.length) resultBox.appendChild(renderPinnedComments(pinned));
        let imageWidget = null;
        const actions = el("div", {}, [
          el("button", { onclick: () => copyToClipboard(post) }, "Copy"),
          el("button", { class: "secondary", onclick: (e) => {
            if (imageWidget) { imageWidget.remove(); imageWidget = null; e.target.textContent = "🖼 Create image"; return; }
            imageWidget = buildImageCardWidget(extractHeadlineFromPost(post));
            resultBox.appendChild(imageWidget);
            e.target.textContent = "Hide image";
          } }, "🖼 Create image"),
          el("button", { class: "secondary", onclick: () => { setTab("export"); state.activeIdeaId = idea.id; render(); } }, "Go to Export →"),
          el("button", { class: "danger", onclick: () => {
            Store.deleteDraft(saved.id);
            resultBox.style.display = "none";
            toast("Removed — generate again any time.");
          } }, "Not this one, remove")
        ]);
        resultBox.appendChild(actions);
      } catch (err) {
        clearInterval(ticker);
        resultBox.textContent = aiErrorText(err);
      } finally {
        clearInterval(ticker);
        genBtn.disabled = false;
      }
    }
  }, "⚡ Generate post now");

  return el("div", { class: "idea-card" }, [
    el("div", { class: "idea-meta" }, `${idea.postType ? postTypeLabel(idea.postType) + " · " : ""}${sourceLabel(idea.source)}${idea.pillar ? " · " + idea.pillar : ""}${idea.week ? " · " + idea.week : ""}${idea.suggestedHook ? " · suggested hook: " + idea.suggestedHook : ""}`),
    el("div", { class: "idea-text" }, idea.text),
    el("div", { class: "idea-actions" }, [
      genBtn,
      el("button", { class: "secondary", onclick: () => { setTab("drafts"); state.activeIdeaId = idea.id; render(); } }, "Pick hook manually →"),
      el("button", { class: "danger", onclick: () => { Store.deleteIdea(idea.id); render(); } }, "Delete")
    ]),
    resultBox
  ]);
}

function sourceLabel(source) {
  return {
    client_question: "Client question",
    comment_question: "Comment/DM question",
    mistake_learned: "Lesson learned",
    competitor: "Competitor angle",
    plan: "From Topic & Hook Generator",
    other: "Note"
  }[source] || "Note";
}

// ---------- 3. Post Draft ----------
function renderDrafts() {
  const container = el("div", { class: "panel" });
  container.appendChild(el("h2", {}, "Post Draft"));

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
    el("div", { class: "idea-meta" }, `${idea.postType ? postTypeLabel(idea.postType) + " · " : ""}${sourceLabel(idea.source)}${idea.pillar ? " · " + idea.pillar : ""}`),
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
  const genHooksBtn = el("button", {
    class: "primary",
    onclick: async () => {
      genHooksBtn.disabled = true;
      aiOutput.textContent = "Generating...";
      try {
        const result = await generateWithAI(buildHookPrompt(idea));
        aiOutput.textContent = result;
        aiOutput.dataset.lastHooks = result;
      } catch (err) {
        aiOutput.textContent = aiErrorText(err);
      } finally {
        genHooksBtn.disabled = false;
      }
    }
  }, "Generate 4 hook options" + status);
  container.appendChild(genHooksBtn);
  container.appendChild(aiOutput);

  container.appendChild(el("h3", {}, "Full draft"));
  const chosenHookInput = el("textarea", { rows: "2", placeholder: "Paste or write the hook you want to open with" });
  container.appendChild(labeledWrap("Chosen hook", chosenHookInput));
  const draftOutput = el("div", { class: "ai-output" });
  const draftPreview = el("div", {});
  const genDraftBtn = el("button", {
    class: "primary",
    onclick: async () => {
      if (!chosenHookInput.value.trim()) { draftOutput.textContent = "Pick/write a hook first."; return; }
      genDraftBtn.disabled = true;
      draftOutput.textContent = "Generating...";
      draftPreview.innerHTML = "";
      try {
        const result = await generateWithAI(buildDraftPrompt(idea, chosenHookInput.value.trim()));
        draftOutput.textContent = result;
        draftOutput.dataset.lastDraft = result;
        draftPreview.appendChild(renderLinkedInPreview(result));
      } catch (err) {
        draftOutput.textContent = aiErrorText(err);
      } finally {
        genDraftBtn.disabled = false;
      }
    }
  }, "Generate full draft");
  container.appendChild(genDraftBtn);
  container.appendChild(draftOutput);
  container.appendChild(draftPreview);

  container.appendChild(el("button", {
    class: "secondary",
    onclick: () => {
      if (!draftOutput.textContent || draftOutput.textContent === "Generating...") return;
      Store.addDraft({
        ideaId: idea.id,
        pillar: idea.pillar || "",
        postType: idea.postType || "",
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

// ---------- LinkedIn post preview (mock-up only, nothing is actually posted) ----------
// LinkedIn folds a post behind "…see more" at roughly 210 characters — same
// number the methodology (data/methodology.js) already tells the AI to write
// hooks under. Find a clean break (newline, else space) near that point so
// the fold marker doesn't land mid-word.
function findFoldPoint(text, target) {
  if (text.length <= target) return text.length;
  const nl = text.lastIndexOf("\n", target);
  if (nl > target * 0.5) return nl;
  const sp = text.lastIndexOf(" ", target);
  if (sp > target * 0.5) return sp;
  return target;
}

function renderLinkedInPreview(postText) {
  const profile = Store.getProfile() || {};
  const name = (profile.displayName || "").trim() || "Your Name";
  const headline = (profile.headline || "").trim() || "Add your name + headline in Setup for an accurate preview";
  const initial = name.trim().charAt(0).toUpperCase() || "Y";
  const foldAt = findFoldPoint(postText, 210);
  const before = postText.slice(0, foldAt);
  const after = postText.slice(foldAt).trim();

  const bodyChildren = [el("span", {}, before)];
  if (after) {
    bodyChildren.push(el("div", { class: "li-fold" }, "↑ visible before “…see more” is tapped (~210 characters)"));
    bodyChildren.push(el("span", { class: "li-text-rest" }, after));
  }

  return el("div", { class: "li-preview-wrap" }, [
    el("p", { class: "hint li-preview-label" }, "Preview — roughly how this looks as a LinkedIn post:"),
    el("div", { class: "li-preview" }, [
      el("div", { class: "li-preview-head" }, [
        el("div", { class: "li-avatar" }, initial),
        el("div", { class: "li-id" }, [
          el("div", { class: "li-name" }, name),
          el("div", { class: "li-headline" }, headline),
          el("div", { class: "li-meta" }, "Now · 🌐")
        ])
      ]),
      el("div", { class: "li-body" }, bodyChildren),
      el("div", { class: "li-reactions" }, "👍 ❤️ 💡"),
      el("div", { class: "li-actions" }, [
        el("span", {}, "👍 Like"),
        el("span", {}, "💬 Comment"),
        el("span", {}, "🔁 Repost"),
        el("span", {}, "✉️ Send")
      ])
    ])
  ]);
}

// ---------- 4. Batch Planner ----------
function renderPlanner() {
  const container = el("div", { class: "panel" });
  container.appendChild(el("h2", {}, "Batch Planner"));
  container.appendChild(el("p", { class: "hint" },
    "Assign saved drafts to days. Each weekday shows the post type planned for it (from your weekly rhythm in Setup). " +
    "The tool warns (doesn't block) if a draft's type doesn't match its day, or if two consecutive scheduled days share the same pillar, and flags old posts for recycling."));

  const profile = Store.getProfile() || {};
  const drafts = Store.getDrafts();
  const plan = Store.getPlan();

  const grid = el("div", { class: "planner-grid" });
  let lastPillar = null;
  WEEKDAYS.forEach((day, dayIndex) => {
    const slot = cycleSlotForWeekday(profile, dayIndex);
    const assignedId = plan[day];
    const assigned = drafts.find(d => d.id === assignedId);
    const pillarWarn = assigned && lastPillar && assigned.pillar && assigned.pillar === lastPillar;
    const typeWarn = assigned && assigned.postType && assigned.postType !== slot.type;
    const warn = pillarWarn || typeWarn;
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
      }, `${d.postType ? "{" + postTypeLabel(d.postType) + "} " : ""}${d.pillar ? "[" + d.pillar + "] " : ""}${truncate(d.hook || d.body || "", 40)}`))
    ));

    grid.appendChild(el("div", { class: "planner-day" + (warn ? " warn" : "") }, [
      el("div", { class: "planner-day-label" }, day),
      el("div", { class: "planner-day-type" }, `Day ${slot.day} · ${postTypeLabel(slot.type)}`),
      select,
      pillarWarn ? el("div", { class: "warn-text" }, "⚠ same pillar as previous day") : null,
      typeWarn ? el("div", { class: "warn-text" }, `⚠ this day is planned as ${postTypeLabel(slot.type)}, this draft is ${postTypeLabel(assigned.postType)}`) : null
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
      const cardBox = el("div", { class: "idea-card" }, [
        el("div", { class: "idea-meta" }, `${d.postType ? postTypeLabel(d.postType) + " · " : ""}${d.pillar || "(no pillar)"}`),
        el("pre", { class: "draft-text" }, text),
        (d.pinnedComments && d.pinnedComments.length) ? renderPinnedComments(d.pinnedComments) : null,
        el("button", { onclick: () => copyToClipboard(text) }, "Copy"),
        el("button", { class: "secondary", onclick: (e) => {
          const existing = cardBox.querySelector(".image-card-widget");
          if (existing) { existing.remove(); e.target.textContent = "🖼 Create image"; return; }
          cardBox.appendChild(buildImageCardWidget(extractHeadlineFromPost(d.body)));
          e.target.textContent = "Hide image";
        } }, "🖼 Create image"),
        el("button", { class: "danger", onclick: () => { Store.deleteDraft(d.id); render(); } }, "Delete")
      ]);
      container.appendChild(cardBox);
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
    const typeText = d.postType ? postTypeLabel(d.postType) + " · " : "";
    const pinnedText = (d.pinnedComments && d.pinnedComments.length)
      ? "Pinned comments:\n" + d.pinnedComments.map((c, n) => `${n + 1}. ${c}`).join("\n") + "\n\n"
      : "";
    md += `### ${i + 1}. ${typeText}${d.pillar || "(no pillar)"}\n\n${d.hook ? d.hook + "\n\n" : ""}${d.body || ""}\n\n${pinnedText}---\n\n`;
  });
  return md;
}

function toCSV(drafts) {
  const rows = [["postType", "pillar", "hook", "body", "pinnedComments", "status", "createdAt"]];
  drafts.forEach(d => rows.push([postTypeLabel(d.postType), d.pillar || "", d.hook || "", (d.body || "").replace(/\n/g, " "), (d.pinnedComments || []).join(" || ").replace(/\n/g, " "), d.status || "", d.createdAt || ""]));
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
  const providerSelect = el("select", {
    onchange: () => { baseUrlWrap.style.display = providerSelect.value === "openai" ? "flex" : "none"; }
  }, [
    el("option", { value: "anthropic", selected: settings.provider === "anthropic" ? "selected" : null }, "Anthropic (Claude)"),
    el("option", { value: "openai", selected: settings.provider === "openai" ? "selected" : null }, "OpenAI / OpenAI-compatible gateway")
  ]);
  const keyInput = el("input", { type: "password", value: settings.apiKey || "", placeholder: "sk-... or your Anthropic key" });
  const modelInput = el("input", { type: "text", value: settings.model || "", placeholder: "optional — defaults to a sensible model" });
  const baseUrlInput = el("input", { type: "text", value: settings.baseUrl || "", placeholder: "default: https://api.openai.com/v1" });
  const baseUrlWrap = labeledWrap(
    "Base URL override — only for OpenAI-compatible gateways (e.g. Token Harbor: https://tokenharbor.ai/v1)",
    baseUrlInput
  );
  baseUrlWrap.style.display = settings.provider === "openai" ? "flex" : "none";

  container.appendChild(labeledWrap("Provider", providerSelect));
  container.appendChild(labeledWrap("API key", keyInput));
  container.appendChild(labeledWrap("Model override (optional — check your provider's dashboard for the exact model ID, e.g. Token Harbor's own model name)", modelInput));
  container.appendChild(baseUrlWrap);

  container.appendChild(el("div", { class: "idea-card" }, [
    el("div", { class: "idea-meta" }, "Important: Claude Pro / claude.ai subscription ≠ API key"),
    el("div", {}, "A claude.ai Pro subscription only works inside the Claude chat app — it has no API key and can't be pasted here. " +
      "For the Anthropic option above you'd need a separate pay-as-you-go key from console.anthropic.com (its own billing, not Pro). " +
      "For a no-extra-cost route: pick 'OpenAI / OpenAI-compatible gateway' above, paste your Token Harbor key as the API key, and set the Base URL to https://tokenharbor.ai/v1 — then put whatever model ID Token Harbor's own dashboard shows you into the Model override field.")
  ]));

  container.appendChild(el("button", {
    class: "primary",
    onclick: () => {
      Store.saveSettings({ provider: providerSelect.value, apiKey: keyInput.value, model: modelInput.value, baseUrl: baseUrlInput.value });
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
