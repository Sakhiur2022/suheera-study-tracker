# Architecture

Plain HTML/CSS/JS, no build step. Scripts are classic `<script>` files that share one global
namespace, `window.Study`, so the site works from `file://` as well as from GitHub Pages
(ES modules would not load from `file://`).

## Layout

```
assets/
  site.css                      hub-page styles (unchanged)
  css/
    tracker.css                 rules shared by every tracker page
    exam-tracker.css            rules for exercise-set trackers (ellipse, parabola, ...)
  js/
    core/                       no knowledge of trackers
      constants.js              ALL, DIFFS, STATUSES, STATUS_CLASS
      dom.js                    $, bn, esc, fillSelect
      markdown.js               tiny markdown for book text
      observable.js             Observer: createObservable()
      storage.js                Adapter over localStorage
      clipboard.js              Adapter: copyText(), copyWithFeedback()
    tracker/                    the shared tracker engine
      status-store.js           per-problem status, persisted (Observer)
      strategies.js             filter + sort Strategies
      progress.js matrix.js list.js controls.js     the render steps
      create-tracker.js         Template Method skeleton (createTracker)
    presets/
      exam-problem-tracker.js   Factory for "tuple rows" pages (ellipse, parabola)
practice/.../<page>/
  data.js                       data only
  main.js                       the page's configuration
```

## Where each pattern lives

| Pattern | Where | What it replaced |
| --- | --- | --- |
| Template Method (by composition) | `tracker/create-tracker.js` | the render pipeline copy-pasted in 3 `main.js` files |
| Strategy | `tracker/strategies.js`, each page's `view`, `sorts` | `if (sort === "imp")` branches and per-page row markup |
| Observer | `core/observable.js`, `tracker/status-store.js` | handlers calling `renderAll/renderList/renderProgress` by hand |
| Adapter | `core/storage.js`, `core/clipboard.js` | repeated `try/catch` around localStorage and two copy implementations |
| Factory | `presets/exam-problem-tracker.js` | ellipse and parabola being byte-for-byte the same logic |

## Adding a new exercise-set page (e.g. hyperbola)

1. Copy `practice/higher-math-2/conics/ellipse/` to `.../hyperbola/`.
2. Replace the data in `data.js` (`CLUSTERS`, `ROWS`).
3. In `main.js` set a **new, unique** `storageKey`.
4. Keep the same `<script>` and `<link>` tags in `index.html` (adjust the `../` depth if needed).

## Things to keep stable

The `storageKey` values (`ellipse-tracker-status-v1`, `conics-tracker-status-v1`,
`c-programming-tracker-status-v1`, `december-mas-status-v1`, `ict-ch2-written-questions-status-v1`) hold people's saved progress. Do not rename them.

## study/december-mas (31-day revision routine)

Own small MVC under `study/december-mas/`: `data.js` (generated from the xlsx, data only), `model.js`
(Observer state + progress maths, persisted via `Study.storage`), `views.js` (pure render functions),
`main.js` (wiring). Topic keys are `t<id>` (id = row order in the xlsx Topics sheet) and revision/mock slot
keys are `r<day>-<slot>`; regenerating `data.js` from a changed sheet can shift ids, so bump the storage key
version if topics are added or reordered.

## practice/biology-1/chapter-1 (জীববিজ্ঞান ১ম পত্র · ১ম অধ্যায়)

Five study modes over one markdown chapter, each a page under `chapter-1/<mode>/` (`revision`, `blueprint`,
`concepts`, `points`, `book`), plus a card-grid hub at `chapter-1/index.html`. Everything works from `file://`
(no fetch), so the markdown is embedded as data.

- `book-data.js` — **generated** by `tools/build_bio1_ch1.py botany_chapter_1.md`: the chapter markdown with
  `![caption](fig:<name>)` lines injected under the right headings, plus `figs` (name → Bangla caption). Do not hand-edit.
- `study-data.js` — hand-written data for revision facts, blueprint rows, concepts and points. Figures are referenced
  by a fragment of the file name (e.g. `fig_1_07`); a cross-link keyword (`find`) jumps to the first book heading containing it.
- `page.js` — one renderer per mode + lightbox. Bengali matching goes through `normalize("NFD")` because the same letter
  can be encoded two ways.
- `assets/js/core/markdown-full.js` — full markdown (tables, nested lists, figures, `$..$` LaTeX-lite). The older
  `markdown.js` stays for the other pages.
- `assets/css/book.css` — green playful theme, scoped by `body.bio`, loaded after `site.css`. Figures: `assets/img/bio1-ch1/`.
- Storage keys (do not rename): `bio1-ch1-revision-v1`, `bio1-ch1-fontsize`.

## practice/physics-1/chapter-3 (পদার্থবিজ্ঞান ১ম পত্র · ৩য় অধ্যায়: গতিবিদ্যা)

Same five study modes as biology (`revision`, `blueprint`, `concepts`, `points`, `book`) plus a sixth page, `lab/`
(প্রক্ষেপণ ল্যাব), under a card-grid hub at `chapter-3/index.html`. Works from `file://`.

- `book-data.js` — **generated** by `python3 tools/build_phy1_ch3.py physics_1st_paper_chapter_3_dynamics.md`
  (the markdown already carries `![caption](figures/<name>.png)`; the script rewrites them to `fig:<name>`, splits figures out of list items and
  checks every file in `assets/img/phy1-ch3/` is used). Do not hand-edit.
- `study-data.js` — hand-written revision / blueprint / concepts / points (namespace `Study.phy1ch3`).
- `page.js` — copy of the biology renderer pointed at `phy1-ch3` (adds the `lab` entry to the mode bar).
- `assets/vendor/katex/` (KaTeX 0.16, woff2 fonts only, works offline) + `assets/js/core/tex.js` (adapter `Study.tex.render(src, display)`) + `assets/css/tex.css`.
  `markdown-full.js` uses it only when it is loaded, so the biology pages are unchanged.
- `assets/css/phy.css` — blue/violet palette over `book.css` (`<body class="bio phy">`); `assets/css/lab.css` — lab widgets.
- `lab/index.html` — **Lab Hub**: one big card per lab with a flat-vector SVG scene (3 ready, 4 greyed “শীঘ্রই” cards: graphs,
  equations of motion, relative motion, free fall). A new lab = new folder `lab/<name>/` (index.html + `<name>.js`, set `data-base="../../"` on `<body>`
  so the mode bar links resolve) + one card in the hub.
- `lab/lab-core.js` — shared: `phys(p)` (projectile maths, any launch height), canvas `Stage`, and `ui` helpers
  (`slider`, `tog`, `bind`, `cv` HiDPI canvas, `arrow`, `practice(root, items, storageKey)` for hint/check problem lists).
- `lab/circular/` — tabs পাঠ (5 guided steps) · খেলো (3 real-life scenes: merry-go-round, stone on a string, car on a bend) ·
  গেম (“cut the string” tangent game, “car on a bend” friction-limit game) · অনুশীলন. `lab/calculus/` — পাঠ (6 steps: car + s–t graph,
  slope = v, secant→tangent, v–t, area = s, free presets) · গ্রাফ-জুটি (match s→v→a graphs) · অনুশীলন. Tabs via `ui.tabs`.
- `lab/projectile/lab.js` — five tabs:
  পাঠ (5 guided steps), সিমুলেটর (sliders, vectors, graphs, ghost 90°−θ shot), চ্যালেঞ্জ (target game, 5 levels),
  সমাধান (auto step-by-step solver with chapter presets), অনুশীলন (8 problems with hints, checking, “show in simulator”).
- Storage keys (do not rename): `phy1-ch3-lab-v1` (projectile: solved problems, best stars), `phy1-ch3-circ-v1/v2`, `phy1-ch3-calc-v1/v2`, plus `phy1-ch3-revision-v1`, `phy1-ch3-fontsize`.

### december-mas: ২য় পত্র মোড (পরীক্ষা ২০২৭-০১-০৪)

`model.js`-এর `PAPER_VIEW = "2nd"` হলে `plan.js` (`Study.masPlan.build(data, PLAN)`) মূল `data.js` না ছুঁয়ে ১ম পত্র বাদ দিয়ে (ICT-র মতো পত্রহীন বিষয় থাকে)
`PLAN.start` (২০২৬-১২-০৮) থেকে পরীক্ষার আগের দিন (২০২৭-০১-০৩) পর্যন্ত রুটিন নতুন করে সাজায়। `PAPER_VIEW = null` করলে আগের পূর্ণ ৩১ দিনের রুটিন ফেরে।

- Interleaving: শিখন পর্বে প্রতিদিন ৪টি আলাদা বিষয়; প্র্যাকটিস পর্বে ৭ বিষয় ঘুরিয়ে।
- Spaced repetition: প্রতিটি স্লট ১, ৩, ৭ দিন পর স্লট ১-এর প্রথম পোমোডোরোয় (`slot.review`, কী `v<দিন>-<ক্রম>`)।
- Active recall: প্রতি স্লটের শেষ পোমোডোরো; পরে প্র্যাকটিস পর্ব ও মক।
- Pomodoro: `slot.pom` = `[[কোড, লেখা], ...]` (২ ঘণ্টা = ৪, ১.৫ ঘণ্টা = ৩); `views.js` `pomHtml` দেখায়।
- ভারী শুরু, হালকা শেষ: শিখন (প্রতিদিন ৭ ঘণ্টা) → প্র্যাকটিস → মক → ৫.৫ → ৩.৫ → ২.৫ → ১.৫ ঘণ্টা।

টপিকের `t<id>` অপরিবর্তিত, তাই ✔ বজায় থাকে। স্টোরেজ কী `december-mas-status-v3` (প্রথমবার `v2` থেকে শুধু ✔ নেয়, শুরুর তারিখ নয়)।
`review` ও `pom` ডেটা-অনুযায়ী নতুন; স্পেসড রিভিশনের ✔ দিন/স্লট ক্রম বদলালে হারাতে পারে।
