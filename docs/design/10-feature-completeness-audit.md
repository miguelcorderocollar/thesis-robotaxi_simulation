# Feature completeness audit

Baseline source audit of commit f660d8d. Subsequent corrections expose regional CO₂ and GDP percentages and remove inactive fallback-share controls. Those findings below describe the baseline, not the corrected UI. The [release review](11-ui-review-and-release.md) records current status.

Read-only comparison of the current worker result contract, visible result UI, and design promises. This report distinguishes engine support from user-visible functionality; it does not claim full notebook parity.

## Working and visible

The grouped picker exposes 13 selectable measures (`web/components/robotaxi-lab.tsx:903-970,1285-1310`): Robotaxi miles, fleet in service, production, retirements, miles per car, optional US VMT share, platform revenue, avoided CO₂, cars displaced, US pollution savings, hours, person-years, and potential GDP. Except for time-invariant miles per car, these show an annual global mean and P25–P75 band, with a reporting year and chart scrubber. The annual table is for the selected measure only, not a single table of every result (`web/components/robotaxi-lab.tsx:785-901,1432-1510,1575-1587,1865-1928`).

For selected-year comparisons, regional bars expose Robotaxi miles, surviving fleet, platform revenue, absolute CO₂ avoided, hours/person-years, and potential GDP. These are bars/readouts for one pinned year, not separate regional timelines. CO₂ reads “Not modeled” outside USA, Europe, and China; GDP coverage follows the configured productivity regions (`web/components/robotaxi-lab.tsx:1434-1452,1512-1530,1687-1769`).

Two sample-level distributions are visible: owner annual revenue histograms for Asia and non-Asia (independent of the reporting year), and the displacement-coefficient histogram under Cars displaced, with its basis year shown. The histograms are compact summaries: owner values share a scale and show medians plus means; the displacement histogram shows its median and endpoints. They do not reproduce the notebook's mean/quartile marker treatment (`web/components/robotaxi-lab.tsx:1532-1573,1773-1863`; `web/lib/simulation.ts:360-369`). Draw count, seed, runtime, and whether the visible result is previous or current are also shown (`web/components/robotaxi-lab.tsx:1362-1371`).

## Engine data with no visible route

The result type contains `regionalCo2SavedPercentage` and `regionalExtraGdpPercentage`, and the engine computes and returns them. No current component reads either field. They are unavailable as charts, regional detail, or table data even though the earlier output plan called for separate percentage views (`web/lib/types.ts:108-116`; `web/lib/simulation.ts:325-356,399-406`; `docs/design/02-design-proposal.md:75-80`).

`result.regionShares` is also returned but never read by the UI. It echoes configured fallback shares; it is not the realized regional output share for a simulated year (`web/lib/types.ts:120`; `web/lib/simulation.ts:410`).

The Advanced editor exposes **Fallback shares**, but ordinary validated runs sample `regionalDistribution` for all five regions and normalize those sampled values for each simulation/year. `regionalShares` is used only when a regional range is missing; current validation requires all five ranges, and partial configuration import fills them from defaults. So changing the visible fallback-share values does not change normal UI runs. This is an inactive compatibility/fallback field in the current workflow and should be labeled as such or removed from ordinary editing (`web/components/robotaxi-lab.tsx:433-442`; `web/lib/simulation.ts:251-264,568-570`; `web/lib/configuration.ts:153-198,448-460`).

The worker returns global summaries for yearly outputs and regional summaries for selected measures, not the individual Monte Carlo paths. Raw sample arrays are returned only for owner revenue and displacement coefficient (`web/lib/types.ts:81-85,91-120`). As a result, the interface cannot show arbitrary per-year histograms, correlations between metrics, or annual uncertainty distributions for each region. Regional production and retirements are not in the result contract either; only their global summaries are returned (`web/lib/types.ts:97-116`; `web/lib/simulation.ts:381-410`).

## Notebook charts outside the current experience

Some gaps are explicit deferrals in the design plan. Deployment-date histograms require sampled dates/bins that the worker does not return. Full VMT fit, forecast, residual, and residual-density diagnostics are outside the browser result; it ships a compact June VMT denominator and exposes only US Robotaxi share. The notebook's multi-series displacement comparison uses intermediate series absent from the result type. The plan marks these as future parity or notebook/Method material (`legacy/robotaxi-thesis-model.ipynb`, cells 20 and 26–29, 46; `docs/design/02-design-proposal.md:84`).

Other notebook views are only partly represented:

- The historical stacked production-by-region plot (cell 12) is absent; historical production is a fleet starting basis, not a displayed historical series.
- Global production, retirements, and fleet timelines are selectable, but the notebook's regional production and retirement timelines (cell 17) are unsupported because no regional series are returned. Regional fleet is available only in the pinned-year breakdown.
- Regional Robotaxi miles, revenue, absolute CO₂, and time-saving trajectories (cells 25, 32, 38, 50) are represented by pinned-year bars rather than their annual regional plots.
- The notebook's regional CO₂-saved percentage and potential-GDP percentage charts (cells 40 and 51) have engine data but no UI route, as noted above.

The current one-chart design deliberately narrows earlier information architecture: the 01 brief's “All outputs” table and 02's full output catalog are replaced by a grouped metric picker plus an annual table for the selected metric. The later 07 rethink and 09 implementation describe that direction. That is a presentation choice, but the hidden percentage series remain an unresolved gap against the 02 output plan (`docs/design/01-ux-brief.md:65-77`; `docs/design/02-design-proposal.md:62-91`; `docs/design/07-ui-rethink.md:3,59-73`; `docs/design/09-ui-motion-implementation.md:16,46`).

## Audit limits and documentation note

This audit inspected source and notebook cells; it did not run a browser or simulation, as requested. Notebook references use cell numbers because the notebook is JSON. The design set has one stale cross-reference: 08 lines 40–51 still reports historical stock discrepancies, while 09 lines 36–38 says those defaults have been reconciled. That data issue is outside this feature audit, but 08 should be brought into line with the current code and 09.
