# From model app to thesis site

Proposal, 6 December 2026. Based on the live site at master-thesis.miguelcorderocollar.com (desktop 1280×800 and 390×844), the current source, and the published thesis PDF (120 pages, about 23,000 words, submitted 4 December 2021 at TUM). No code changes are included.

## 1. Purpose

Today the site answers one question: "What does the model output if I change these assumptions?" It assumes the visitor already knows the thesis. Most visitors won't. They arrive from Miguel's personal site, GitHub or a link someone shared, and the first screen they see is ten density curves.

The site should answer three questions, in this order:

1. **What did this thesis argue?** One screen, readable in 30 seconds.
2. **Why should I believe it, and what does it depend on?** Insights and the full text.
3. **What happens if I disagree with an assumption?** The model.

The model is the most distinctive part, but it supports the argument; it doesn't replace it.

There is a second angle the current site ignores: **the thesis is five years old.** It assumed a US Robotaxi launch window peaking around early 2024 and projected to 2040. A reader in 2026 will immediately ask how that compares with what happened. Handled honestly, "2021 projections, read in 2026" is the most interesting hook the site has. Handled badly (or ignored), it makes the site look stale.

### Audience (hypotheses, not research)

| Visitor | Arrives wanting | Leaves satisfied if |
| --- | --- | --- |
| Recruiter, peer, someone evaluating Miguel | A sense of the work and its quality | They grasp the question, method and main findings in under 2 minutes |
| AV/Tesla-curious reader | The headline numbers and whether they hold up | They see the findings, the uncertainty and the 2026 context |
| Student or researcher | Method, sources, reproducibility | They can read the chapter, inspect inputs and export the configuration |

## 2. Site structure

```text
Overview   Thesis   Insights   Model   About
```

| Route | Purpose | Contents |
| --- | --- | --- |
| `/` Overview | The 30-second version | Title, one-paragraph summary, 4 headline findings with numbers and uncertainty, one live chart from the reference run, "Written December 2021" context line, three entry points |
| `/thesis`, `/thesis/[chapter]` | Readable thesis | Chapter pages from Markdown/MDX, sticky table of contents, figures, footnotes and references, PDF download, "Explore in the model" links from chapter 5 |
| `/insights` | Curated argument | 6–8 findings, each with claim, chart, what drives it, thesis section link and model link; a sensitivity view; a "2021 vs 2026" retrospective |
| `/model` | The current app | Unchanged workflow, plus URL state so other pages can deep-link to a measure, year and preset |
| `/about` | Context and credits | Author, TUM, examiner, Python → web story, method notes now in the Info dialog, citation (BibTeX), repository, license |

The current root URL has inbound links. Keep `/` as Overview and make sure the Overview's primary action reaches the model in one click. Old `/?…` links have no state to preserve today, so no redirect logic is needed.

### Overview

Headline findings the thesis states in its conclusions (chapter 6):

- Robotaxi network revenue of about half a trillion dollars per year by 2040, under "conservative inputs"
- About 10% of US vehicle miles travelled by 2040
- Tesla production overtaking Toyota around 2029
- Over 2% of current CO₂ emissions saved in the US and Europe, about 0.7% in China

Show each with the web model's mean and middle 50% for the stated year, not only the thesis's prose figure. **Caveat:** the browser default horizon is 2022–2039, so 2040 claims either need the horizon extended for the Overview run or the copy changed to 2039. Numbers on the Overview must come from the engine, never typed by hand.

### Thesis reader

The thesis covers much more than the model: EV and autonomy background, Tesla's strategy, Wright's law, competition, TAM, regulation, and a literature review on urban planning, accidents, time savings, employment and the environment (chapters 3–4). That context is what makes the model's assumptions defensible, and none of it is on the site today.

Reader design:

- One page per chapter (6 chapters plus abstract, references, appendix). 23,000 words on one page is too long.
- Left: sticky chapter/section table of contents with scroll-spy. Right margin: footnotes and figure captions on wide screens.
- Prose in a proportional reading face at 17–18px, 65–72 characters per line. Keep JetBrains Mono for numbers, labels and code. The all-monospace style is fine for a tool and tiring for long reading.
- Figures as optimized images with captions and zoom. In chapter 5, replace static output charts with live charts from the reference run, plus an "Open in model" link preselecting that measure.
- Reading time per chapter, previous/next navigation, "Cite this" and "Download PDF".
- A short editor's note at the top: written in 2021, lightly reformatted, content unchanged. Typo fixes only, listed.

**Conversion source matters most.** `pdftotext` output is usable for search but loses headings, footnotes, tables and figure placement. The PDF was produced by Word, so the original `.docx` through `pandoc` will give far cleaner Markdown (headings, footnotes, tables, embedded images) in an afternoon. Without it, use a PDF → Markdown converter (such as Docling or Marker) and budget a day or two of manual cleanup for 120 pages and about 60 figures.

Stack: Next.js App Router with MDX (`@next/mdx` or a small content loader), statically generated. No database or CMS.

### Insights

Each insight follows the same anatomy:

```text
Claim (one sentence)            → "By 2035 the network could cover X% of US miles"
Chart (from the reference run)  → mean + middle 50%, same chart component as the model
What drives it                  → the 2–3 inputs that move it most
Read more / try it              → thesis §5.4.x · Open in model
```

Two pieces of new analysis would make this page worth visiting on its own:

1. **Sensitivity (tornado) chart.** Run the engine with each input at its low and high setting and rank inputs by how much they move a key output. This answers "what does the conclusion depend on?" better than any prose. It reuses the existing worker; precompute at build time to keep the page instant.
2. **2021 vs 2026.** For a handful of assumptions (deployment windows, production growth, fares), show what the thesis assumed next to what has since been observed, with sources. Miguel should write and source this section. It must be clearly separated from the thesis content and must not overclaim either way.

A later addition: **scenario comparison** in the model (save run A, change inputs, overlay run B). This is the most-requested feature in tools like this and it feeds Insights directly.

## 3. UI polish first

These apply to the existing model and to the shared shell the new pages will use. Most are small. Line references are to the current source.

### Correctness and clarity

| Issue | Observed | Fix |
| --- | --- | --- |
| Axis ticks at fractions of the maximum | Results y-axis reads 0, 558.1B, 1.1T, 1.7T, 2.2T (`robotaxi-lab.tsx:192`) | "Nice" ticks: 0, 500B, 1T, 1.5T, 2T |
| Sidebar sliders edit the lower bound | Slider says "Participation 25.0%" while the curve beside it peaks at 30% | Label as a range ("Participation 30%, 20–40%") and move the whole distribution, or rename to "Low case". Needs a decision; it changes what the control means |
| ↗ on actions that don't leave the page | Run simulation, Advanced assumptions, Edit ranges (7 uses in `robotaxi-lab.tsx`) | Keep ↗ only for external links; use no icon or a chevron for in-page actions |
| Inconsistent number formatting | "Peak 30 %" vs "25.0%", "Peak 1 $/mi" vs "$0.80 / mi", "6.05 days", "10.25 years" | One formatter per unit with fixed precision rules |
| Unused preload | Console warning: `robotaxi-outline.svg` preloaded but unused (`layout.tsx`) | Drop the preload or load it with the loading component |

### First impression and flow

| Issue | Observed | Fix |
| --- | --- | --- |
| First screen is a wall of input curves | No statement of what the model is or what to do | With an Overview page this is solved for most visitors; in `/model`, open on Results with the reference run computed on load (it takes under a second) |
| Loading car for a sub-second run | Full car animation for a 0.7s run | Show the car only after about 300ms; reruns use a compact status, as planned in doc 07 |
| Mobile hides Run | At 390px, Run lives inside the collapsed Assumptions panel | Sticky bottom bar with Run and a stale-inputs indicator |
| Regional breakdown collapsed by default | Interesting comparison hidden behind a disclosure | Open by default as a compact bar list under the chart |
| Measure picker floats alone | 450px select with empty space beside it; "miles / year · All regions" is low-contrast metadata | One result header: measure picker, unit, region, year in one row |
| Header lacks context | "Robotaxi thesis lab" with no author, institution or date | Site nav plus "Master's thesis · TUM · 2021" |

### Visual system

- **Two typefaces.** A proportional face for prose and headings, mono for data. The current 12–13px mono paragraphs (Info dialog, the operating-assumptions explanation) are the least comfortable text on the site.
- **Tokens before pages.** `globals.css` has 13 color tokens and no spacing or type scale. Add a type scale, spacing scale and radius tokens so the reader, insights and model share them.
- **Split the monolith.** `robotaxi-lab.tsx` is 2,027 lines and `globals.css` 1,709. Extract the chart, result header, sidebar, dialogs and formatters before adding routes; the Overview and Insights pages need the chart and formatters as reusable components.
- **Light mode for reading** is worth considering for the thesis reader only. The dark workspace suits the model.

## 4. Order of work

| Phase | Scope | Size |
| --- | --- | --- |
| 0. Polish and foundation | Fixes in section 3, formatters, nice ticks, tokens, component split, shared site header and nav, model moved to `/model` | 1–2 days |
| 1. Overview and About | Landing page with engine-computed findings; Info dialog content moved to About; citation | 1 day |
| 2. Thesis reader | Conversion (depends on source file), MDX pipeline, reader layout, figures, live chapter 5 charts | 2–4 days |
| 3. Insights | Insight cards, precomputed sensitivity chart, 2021 vs 2026 section (Miguel writes the retrospective) | 2–3 days |
| 4. Connections | URL state in the model, deep links from thesis and insights, scenario comparison | 2 days |

Phase 0 is valuable even if nothing else ships.

## 5. Decisions needed

1. Is the original Word file available? It decides whether the reader takes an afternoon or several days.
2. Should the site include a 2021 vs 2026 retrospective, or present the thesis purely as a historical document?
3. Sidebar sliders: keep editing the lower bound (relabelled), or move the whole distribution?
4. Overview headline year: extend the default horizon to 2040 to match the thesis, or state findings for 2039?
