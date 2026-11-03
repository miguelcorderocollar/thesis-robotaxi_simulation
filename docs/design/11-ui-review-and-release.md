# UI review and release checks

3 November 2026. Branch `codex/robotaxi-ui-motion`. This review supersedes the October implementation record for controls, loading and release checks.

## Objective and audience

The browser app lets readers of the thesis inspect how assumptions change projected network scale, platform economics and societal outcomes. The primary task is to choose assumptions, run the model and inspect one measure at a specific year. A large result and uncertainty band deserve the most space. Model mechanics belong in optional detail and Advanced assumptions.

## Corrections after visual review

| Before | After | Why |
| --- | --- | --- |
| Native dropdown opened with unreadable white-on-white options | Dark Base UI select with grouped options, selected indicator and keyboard navigation | Makes every measure readable and selectable |
| Fallback shares looked editable but had no effect on normal validated runs | Removed from ordinary editing; compatibility JSON field retained | Every visible control should affect the model |
| Fractional regional shares displayed many decimal places | Regional production ranges shown in percentages | Readers can understand and edit the units |
| Wide minus/input/plus controls on every scalar row | Compact plain numeric inputs; steppers only for horizon and draw count | Removes repeated buttons and wasted space |
| Small car appeared after the first timer tick | Immediate vector car up to 560px wide with a pausable scan | Gives clear feedback as soon as Run is pressed |
| Global output navigation competed with Explore controls | One measure picker beside the year control | The action and changed result stay together |
| Regional CO₂ and GDP percentages existed only in engine output | Regional detail toggles between amounts and percentages | Exposes useful comparisons without adding primary navigation |
| Zero divisors could create non-finite output | Configuration validation rejects zero divisors and invalid physical ranges | Invalid runs fail before starting the worker |

The explanatory slogans identified by Miguel remain removed. Range semantics stay available to assistive technology and in Method. The dialog shell stays the same size across sections, with internal scrolling and persistent Close/Apply controls. A distinct uncertainty mark replaces repeated car branding.

## Motion choices

Emil's design engineering and animation skills guide these choices. Pointer-opened dialogs enter in 250ms and exit in 180ms. Dropdowns use a short 180ms opacity/scale transition from their trigger. Button presses use 120ms feedback. Detail expansion is interruptible. Frequently changed chart values and year selection update immediately. Keyboard input bypasses motion; reduced-motion rules remove spatial movement and the car scan. The car pauses offscreen or when the document is hidden. The simulation runs in a worker and is never artificially delayed to display animation.

## Verification

| Check | Result |
| --- | --- |
| Automated regression suite | 23 tests passed, covering original reference values, configuration parsing/round trips, presets, bounds and zero-value cases |
| TypeScript | `npm run typecheck` passed |
| Production build | `npm run build` passed on Next 16.4.4; explicit project roots remove the parent lockfile warning |
| Dependency audit | `npm audit --audit-level=low`: zero vulnerabilities, including development dependencies |
| Real production worker | 5,000 draws, 2022–2039, fixed seed: 2030 miles mean 558.4B, middle 50% 414.6B–679.7B; completed in 0.42s in the checked session |
| Edge configuration | Imported 2022-only, 100 draws and zero participation; output was finite zero revenue; SVG contained no NaN |
| Keyboard | Arrow/Enter selected Fleet in service through the custom popup; prior review also checked Escape and focus restoration |
| Responsive layout | 390×844 mobile breakpoint; page client/scroll widths both 375px; modal had no horizontal overflow; section select worked inside the dialog |
| Loading | Actual initial production run captured with car visible immediately, without the dev badge |
| Configuration editor | JSON edit/apply exercised in production; automated serialization/import round trips pass |
| Regional percentage views | Checked real CO₂ and GDP values; unsupported regions show Not modeled rather than zero |
| Console | No warnings or errors in the checked production flow |

## Remaining release checks and scope

The native Download JSON link has a valid Blob URL and download filename, but the in-app browser did not emit a completed download event. Copy JSON reported success from the Clipboard API; the automation clipboard reader returned an empty string, so external clipboard delivery is also unverified. A regular browser download/copy check remains required before calling the release fully verified. The textarea remains editable and selectable. No production deployment was performed.

The worker covers the browser simulation and its 13 selectable measures, regional detail, owner revenue and displacement distributions. This is not complete notebook presentation parity. ARIMA fit/residual diagnostics, deployment-date histograms, historical stacked charts, and regional production/retirement timelines are outside the current worker contract. Regional trajectories are represented by selected-year comparisons. The baseline [feature audit](10-feature-completeness-audit.md) details those distinctions; its hidden percentage and fallback-control findings have been resolved.

Physical mobile devices and OS-level reduced-motion switching were not exercised. Responsive browser layouts and reduced-motion source rules were reviewed.

## Production captures

- [Readable measure dropdown](assets/ui-release-dropdown.jpg)
- [Compact regional inputs](assets/ui-release-fields.jpg)
- [Mobile editor](assets/ui-release-mobile.jpg)
- [Immediate loading car](assets/ui-correction-loading.jpg)

## Visual inputs, 3 November follow-up

The main canvas now opens on Inputs. It visualizes all ten operating ranges, annual production growth assumptions, regional production weights and deployment windows. The left panel remains the editor. Operating rows show the truncated normal density used by the sampler, with the four actual configuration values labelled. The peak sits halfway between lower and upper; their distance determines the standard deviation. Minimum and maximum truncate the curve. These are input distributions, not output quantiles or sampled histograms. Operating rows have separate scales; regional weights and deployment windows use shared scales with explicit endpoints. Weights are normalized inside the model.

Inputs and Results are the two canvas views. Run opens Results; returning to Inputs preserves the completed result. Current inputs update immediately when the left controls change. A status line distinguishes unrun inputs, inputs matching the completed run, and edits made since that run. Advanced editor changes appear after Apply.

Verified production behavior: changing participation from 25% to 26% updates the range visualization; Run opens Results and completes; returning to Inputs reports matching inputs; another edit reports that Results use previous inputs. Type checking and production build pass. Desktop and narrow mobile layouts were visually reviewed, including growth-axis labels and shared scales. Mobile document widths matched, with no horizontal overflow. No simulation math or defaults changed.

The browser review caught an SVG title hydration mismatch on the initial Inputs page. Rendering each chart title as one string fixed it. Reloads of the development and rebuilt production pages then produced no new hydration errors.

The later distribution clarification replaced the operating range bars with density curves computed from the same center, standard deviation, and bounds as `sampleTruncatedNormal`. Lower and upper are one standard deviation either side of the center before truncation; they are not percentiles. A slider edit moves the lower parameter and changes the curve immediately. This change affects the input display and explanatory text only.

Regional production weights and deployment dates use that same sampler. Their input panels display corresponding density curves and peak values. Regional curves share a percentage axis starting at zero; deployment curves share the earliest minimum and latest maximum date. The panel shows each shared axis once. Exact minimum, lower, upper and maximum values remain in Advanced assumptions and each chart's accessible description. This exposes the difference between regions that separate row scales concealed. The regional panel states that sampled weights are normalized together after each draw. The annual growth chart retains its compact per-year interval view because it compares up to 29 yearly distributions at once.

## Distribution layout refinement

| Before | After | Why |
| --- | --- | --- |
| Density SVG kept a 300px intrinsic plot centered in wider panels | Curve stretches across the panel's available width at a fixed, compact height | The minimum and maximum now align with the full row instead of leaving empty sides |
| Peak value floated at the far edge of each row | Peak sits next to the input name in muted text | The label and value read as one unit |
| Large gaps repeated between rows and cards | Shorter curves and tighter row and heading spacing | More assumptions fit on screen while the four range values stay visible |
| Explanatory copy repeated beneath each group | One concise sampling explanation plus the regional normalization note | Keeps the statistical meaning clear without repeating a caption under every curve |

Reviewed at desktop, intermediate and narrow mobile widths. The date and regional cards retain all four range values, and the document has no horizontal overflow.
