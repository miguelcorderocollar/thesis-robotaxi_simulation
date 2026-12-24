# Robotaxi thesis lab

An interactive web visualization of Miguel Cordero Collar's master's thesis on a possible Tesla Robotaxi network.

[Explore the model](https://master-thesis.miguelcorderocollar.com/) · [Read the thesis](https://miguelcorderocollar.com/documents/Tesla%20Robotaxi%20-%20Master%20Thesis.pdf)

The original thesis model was written in Python. This project brings it to the browser so readers can change assumptions, run simulations and explore results without installing Python or opening a notebook. The web engine runs locally in a Web Worker; simulation inputs do not go to a server.

## Explore

The **Inputs** view shows the sampled probability curves for operating assumptions, regional production weights and deployment dates. Regional curves share one percentage scale, and deployment curves share one date scale so their differences are visible. Annual production growth has a compact year-by-year range chart. The left panel edits the current assumptions; Advanced exposes the full configuration and JSON import/export. Each curve is a truncated normal distribution bounded by the stated minimum and maximum. Regional weights are normalized to 100% after sampling.

Run the model to open **Results**. Select a measure, scrub the reporting year and inspect regional detail, distributions or annual data. Outputs include fleet size, Robotaxi miles, platform and owner revenue, emissions, vehicle displacement, time savings, potential GDP and US vehicle-miles-travelled share. Charts show a mean and the middle 50% of simulated outcomes. Completed results retain the configuration used for that run.

The app opens with a prediction updated in December 2026. The original 2021 thesis settings are still in the picker, unchanged, and "What changed since 2021" lists every number that differs, with its reason and sources. The browser app does not reproduce every notebook diagnostic. See [scope and verification](docs/design/11-ui-review-and-release.md) for details.

## Run locally

Use Node.js 24 LTS and npm.

```bash
cd web
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). No API keys or environment variables are required.

```bash
npm run typecheck
npm test
npm run build
npm start
```

The regression suite compares the browser engine with notebook-derived Python values using a fixed reference run. Different random-number generators require a 3% Monte Carlo tolerance for means and percentile bands.

## Repository

| Path | Contents |
| --- | --- |
| [`web/`](web/) | Next.js interface, TypeScript simulation engine and tests |
| [`legacy/robotaxi-thesis-model.ipynb`](legacy/robotaxi-thesis-model.ipynb) | Original Python research notebook |
| [`legacy/data/`](legacy/data/) | Original CSV assumptions and research inputs |
| [`model/`](model/) | Python reference implementation |
| [`docs/`](docs/) | Architecture, browser guide and design history |

See the [browser guide](web/README.md) and [architecture](docs/architecture.md) for the configuration contract and model flow.

## Deployment

Vercel serves the app from `web/`. The production branch is `main`; GitHub pushes to that branch deploy to [master-thesis.miguelcorderocollar.com](https://master-thesis.miguelcorderocollar.com/). Simulation runs stay in the browser.

## Contributions and attribution

Bug reports and focused pull requests are welcome. Include reproduction steps and distinguish model changes from presentation changes. Preserve the original notebook and source CSVs when changing the web model, and run the checks above before submitting a change.

The bundled JetBrains Mono font includes its [SIL Open Font License](web/public/fonts/OFL.txt). Research inputs and reference images retain their original provenance. This repository does not currently grant a general open-source license.
