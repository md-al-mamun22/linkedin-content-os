# Content OS — a free, open-source LinkedIn content system

A small, honest alternative to paid "LinkedIn content OS" tools. It covers the
part of the job that's actually about **writing better content**, following a
proven 6-step methodology:

1. Fix your audience
2. Pick 3-4 content pillars
3. Capture ideas continuously
4. Write the hook
5. Write the body
6. Batch-write weekly

**It does not** post to LinkedIn, schedule anything, scrape engagement, or
enrich lead profiles. Those features need LinkedIn's official (and tightly
restricted) partner API, a backend server, and a database — and anything that
scrapes LinkedIn without that API risks breaking LinkedIn's Terms of Service
and getting an account banned. This tool stays on the safe side of that line
on purpose: you write and plan here, then paste the final post into LinkedIn
yourself.

## Why this exists

Most "LinkedIn AI" tools are subscription SaaS products. This is a single
static site — no build step, no server, no database, no signup. It runs
entirely in your browser. Fork it, point it at your own niche, and it's
yours.

## Features

- **Setup wizard** — define your niche, audience/ICP, offer ladder, brand
  voice, and 3-4 content pillars. Fully niche-agnostic: works for a
  freelancer, coach, agency, or any other creator.
- **Idea Bank** — a simple form to log ideas the moment they happen (a
  client question, a comment someone left, a mistake you learned from, a
  competitor's angle).
- **Hooks & Drafts** — a library of 6 proven hook patterns (Loss, POV,
  Before/After, Contrast, Number/Time, Confession) you can use by hand, plus
  optional AI-assisted hook and full-draft generation.
- **Batch Planner** — a weekly grid to assign drafts to days, with a warning
  if two days in a row share the same content pillar, and a "recycling
  watch" that flags posts old enough (~4 weeks) to rewrite and reuse.
- **Export** — copy any draft to clipboard, or export everything as
  Markdown, JSON, or CSV.

## AI generation is "bring your own key" (BYOK)

There is no backend. If you want AI-assisted hooks/drafts, you add your own
Anthropic or OpenAI API key in **Settings**. That key is stored **only** in
your browser's `localStorage` and is sent **only** directly from your browser
to that provider's own API when you click Generate — never to any server of
ours, because there isn't one.

If you don't want to use AI at all, you don't have to: the rule-based hook
pattern library, Idea Bank, Planner, and Export all work with zero API key.

## Getting started

No install, no build step. Three ways to run it:

1. **Just open it.** Download/clone the repo and open `index.html` directly
   in a browser.
2. **Local server** (recommended, avoids some browser file:// quirks):
   ```bash
   python3 -m http.server 8000
   # then open http://localhost:8000
   ```
3. **GitHub Pages** (see below) — get a shareable URL, still 100%
   client-side, still private to you (nothing you type is sent anywhere
   except your own AI calls).

## Deploying to GitHub Pages

1. Push this repo to GitHub.
2. In the repo: **Settings → Pages → Source** → select the `main` branch,
   root folder.
3. GitHub gives you a URL like `https://<username>.github.io/<repo>/`.

Because everything lives in `localStorage`, each browser/device has its own
separate data. There's no sync between devices unless you use Export/Import
yourself.

## Making it your own niche

Everything content-specific lives in two places:

- **Setup tab** (in the app itself) — your niche, audience, offers, voice,
  and pillars. This is meant to be filled in per-user, not edited in code.
- **`data/methodology.js`** — the hook pattern library and writing rules.
  These are intentionally generic; tweak the wording here if you want a
  different house style, but the structure (6 hook patterns, body rules,
  6-step methodology) is what the rest of the app is built around.

## Project structure

```
index.html            entry point
css/style.css         all styling
data/methodology.js   hook patterns, writing rules, 6-step methodology (data only)
js/storage.js         localStorage wrapper (profile, ideas, drafts, plan, settings)
js/ai.js              BYOK calls to Anthropic/OpenAI + prompt builders
js/app.js             UI rendering and app logic (no framework, no build step)
```

## Contributing

Issues and PRs welcome — especially more hook patterns, better default
pillar suggestions for specific niches, and accessibility improvements.

## License

MIT — see [LICENSE](LICENSE). Use it, fork it, sell services built on top of
it, whatever helps you ship more consistent content.
