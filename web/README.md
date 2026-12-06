# Browser model

This is the browser version of the thesis model. It runs the Monte Carlo engine in a Web Worker so the page stays responsive and no simulation request reaches a server. The workspace keeps assumptions beside a main canvas with Inputs and Results views. Inputs visualizes operating ranges, annual growth, regional weights and deployment windows directly from the current configuration. Run opens Results. A grouped measure picker and reporting year control update the chart directly; optional regional detail, distributions, definitions and annual data open below it. Previous results remain visible during reruns.

## Local development

```bash
npm install
npm run dev
```

## Sensitivity analysis

```bash
npm run sensitivity
```

Recomputes `data/sensitivity.json`: which assumptions each headline result depends on most, from a fixed-seed 20,000-draw run of the thesis reference. Requires Node.js 24 or later. Method and results: [docs/sensitivity-method.md](../docs/sensitivity-method.md).

## Verification

```bash
npm run typecheck
npm test
npm run build
```

The cross-language regression test compares the browser engine with notebook-derived Python values using a fixed 1,000-draw reference run. The two engines use different seeded random-number generators, so the test uses a 3% Monte Carlo tolerance for means and percentile bands.

The reference fixture is derived from the thesis notebook and its CSV ranges. The browser engine supports the notebook's operating ranges, year-by-year production growth, year-by-year regional production distribution, exact deployment-date ranges, environmental constants, GDP/productivity assumptions, owner economics, and the ARIMA(1,1,1)-based US VMT output. The VMT forecast is shipped as the notebook's compact June rolling-12-month denominator rather than loading a statistics runtime in the browser.

The worker configuration is available in the `Simulation configuration JSON` editor. The visible controls are convenience fields; the JSON object is the complete configuration contract sent to the worker.

The header and favicon use an uncertainty mark. The car outline is reserved for initial simulation loading, with an immediate, pausable scan. Advanced assumptions has a fixed responsive shell, compact numeric fields and percentages in human-readable units.

This app does not reproduce every notebook diagnostic. See [the release review](../docs/design/11-ui-review-and-release.md) for supported scope, verification and remaining release checks.
