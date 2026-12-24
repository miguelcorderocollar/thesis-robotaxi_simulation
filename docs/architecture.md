# Architecture

## Repository layout

```text
legacy/                       Original thesis artifacts
  robotaxi-thesis-model.ipynb Original research notebook
  data/                        Source CSVs used by the thesis model
model/                        Python reference implementation
web/
  app/                        Next.js App Router entry points and styles
  components/                 Browser UI
  lib/data.ts                 Typed defaults and compact derived data
  lib/simulation.ts           Monte Carlo engine
  lib/simulation.worker.ts    Worker boundary for simulation runs
  lib/simulation.test.ts      Regression and behavior tests
  lib/us-share.ts             US result for the two sliders on /watch
  lib/us-share.worker.ts      Quick then full runs while a slider moves
```

## Runtime flow

1. The page builds a typed `SimulationConfig` from the visible controls or the full JSON editor.
2. The page sends that config to `simulation.worker.ts`.
3. The worker samples the configured distributions, builds the regional fleet timeline, and calculates revenue, miles, emissions, displacement, time, GDP, and VMT outputs.
4. The worker returns compact averages and percentile bands to the page.

The workspace keeps the current editable configuration and the last completed run as separate client state. Inputs visualizes the current ranges, growth, regional weights and deployment windows. Results selects one measure and reporting year, with optional regional detail, distributions and annual data. Advanced edits a separate buffer until Apply. Reruns retain the previous result and its configuration snapshot until the worker completes.

`/watch` tells the same result as a short film: 100 cars, with the robotaxi share of US miles lit red. The thesis result is calculated at build time. After the film, two sliders send their position to `us-share.worker.ts`, which answers with 1,000 draws while a slider moves and the usual 5,000 once it rests. The quick answer is corrected by how far a quick thesis run is from the full one.

The deployed app is static Next.js output plus a browser worker. Vercel serves the page and does not run the Monte Carlo loop on the server.

## Configuration contract

`web/lib/types.ts` defines the complete browser input and output contract. The JSON editor exposes:

- operating input ranges from `legacy/data/general_inputs.csv`;
- year-specific production growth ranges;
- regional production distribution ranges;
- exact deployment-date ranges;
- environmental, displacement, productivity, and GDP assumptions;
- the notebook's ARIMA(1,1,1) VMT switch.

The browser tests compare a fixed run with notebook-derived Python values. They allow a small tolerance because the implementations use different random-number generators.
