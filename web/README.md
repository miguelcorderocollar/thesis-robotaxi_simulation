# Browser model

This is the browser version of the thesis model. It runs the Monte Carlo engine in a Web Worker so the page stays responsive and no simulation request reaches a server. The workspace keeps assumptions beside a main canvas with Inputs and Results views. Inputs visualizes operating ranges, annual growth, regional weights and deployment windows directly from the current configuration. Run opens Results. A grouped measure picker and reporting year control update the chart directly; optional regional detail, distributions, definitions and annual data open below it. Previous results remain visible during reruns.

## Two predictions

`lib/data.ts` exports `THESIS_CONFIG` (the published 2021 settings; never change them) and `UPDATED_CONFIG` (December 2026). `DEFAULT_CONFIG` is the one the site opens with; point it at `THESIS_CONFIG` to go back. The conservative and aggressive presets vary the thesis.

The updated numbers and the reason and sources for each live in `lib/updated-prediction.ts`. A test fails if a number differs from the thesis without an entry in `PREDICTION_CHANGES`. Years that have already happened use ranges whose four values are equal, which the engine treats as a known number. Imported JSON that leaves fields out still takes them from the thesis, so old partial files give the same result as before.

Limits of the updated prediction, because the engine keeps the thesis structure:

- It counts only owners' cars. Tesla's own robotaxis are not included, and Tesla expects to own most Cybercabs.
- Each region starts on one date, although US states will differ. After that date the share of owners taking part stays the same every year.
- One regional split covers every year, including past ones.
- Cars built before 2022 never leave the fleet, as in the thesis.
- There is one owner's cost for every region, based on US prices. It is probably too high for China.

## Local development

```bash
npm install
npm run dev
```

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
