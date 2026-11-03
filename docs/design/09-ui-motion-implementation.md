# UI and motion implementation

Historical implementation record for commit f660d8d. The [November release review](11-ui-review-and-release.md) supersedes its control, loading and verification descriptions.

Implemented on `codex/robotaxi-ui-motion`, 21 October 2026. This follows the UI rethink with Miguel's correction to remove repeated explanatory text. The local production preview runs at `http://127.0.0.1:3001`.

## What changed

| Before | After | Why |
| --- | --- | --- |
| Overview/Explore, category tabs, KPI navigation and a catalog all selected results | One grouped metric picker directly above one chart | Keeps selection and response together |
| Introductory slogans, repeated section descriptions and several car marks | Only controls, units, values and run status on the main screen | Gives the result more space |
| Advanced dialog changed size between sections | Fixed responsive shell with scrolling content | Keeps Close, navigation and Apply in place |
| Native file button and inconsistent number controls | Styled file picker and labelled decrement/input/increment groups throughout Advanced | Completes the control family |
| Car plus milestone bar and repeated car identity | Car during substantial initial waits; stage text and Cancel; uncertainty mark for header/favicon | Gives each visual one job |
| Rerun feedback pushed the previous chart down | Cancel replaces the year control temporarily in the toolbar | Preserves the chart's position and the selected year |

Regional detail follows the selected measure. Definitions, uncertainty explanations, owner distributions and annual data open below the chart. The displacement distribution is under Cars displaced, with its basis year stated. Miles per car keeps its time-independent meaning.

The main page contains neither "A simulation of possible outcomes" nor "Original thesis operating ranges". Details about sampled ranges remain in Method and the Advanced editor. Slider descriptions also remain available to assistive technology.

## Motion

Applied the installed `animate` and `emil-design-eng` guidance using CSS and the Web Animations API. No runtime animation dependency was added.

| Interaction | Implementation | Purpose |
| --- | --- | --- |
| Advanced and Method dialogs | 250ms entrance, 180ms exit; opacity and scale `.98 ↔ 1`; `cubic-bezier(.23,1,.32,1)` | Connect opening and closing while retaining native modality and focus return |
| Detail sections | Interruptible 200ms height/opacity transition using the same curve | Explain expansion and collapse; height animation is limited to these disclosures |
| Buttons | 120ms pointer press to `.98`; 160ms arrow feedback on hover-capable devices | Confirm the press without delaying the action |
| Completed results | 200ms opacity entrance on completion | Make replacement of a completed run visible |
| Loading car | Existing pausable sweep, with visibility and reduced-motion handling retained | Indicate active work without pretending it measures completion |

Keyboard actions update immediately. Reduced motion removes press transforms and disclosure movement, uses short dialog fades, and keeps the car static. Chart paths, values, year scrubbing and cursor tracking do not tween. Reduced-motion source behavior was reviewed; OS preference switching was not exercised during this check.

## Configuration and defaults

Deployment windows now match `legacy/data/robotaxi_deployment_date.csv`. Historical fleet stocks now use the sums of the original production CSV. These corrections resolve the discrepancies recorded in the defaults audit.

Simple sliders change only Bear within the current minimum and upper assumption. They no longer expand other endpoints or replace regional deployment windows. Complete preset configurations keep the scalar convenience fields synchronized with all ten effective operating ranges. Choosing a starting point replaces the draft; Reset restores the complete thesis reference.

JSON import is staged and validated before replacing the applied draft. Partial configurations merge with reference defaults. Explicit operating-range values take precedence over scalar convenience aliases. Invalid shapes, non-finite numbers, invalid dates and fractional run settings are rejected. Export/import round-trip tests retain edited advanced values.

Closing Advanced retains its buffer while the applied draft stays unchanged. Changing the simple draft or choosing another starting point establishes a new editor baseline when it is next opened. Results always retain their own completed configuration snapshot.

## Verification

The user story is assumptions → browser worker → completed result snapshot → selected metric/year and optional detail. There is no simulation API, database or service credential in this flow.

| Check | Evidence |
| --- | --- |
| TypeScript | `npm run typecheck` passed |
| Engine and configuration regressions | `npm test`: 19 passed, including original CSV defaults, invalid imports, preset synchronization and full JSON round trips |
| Production output | `npm run build` passed; production preview ran the worker successfully |
| Reference run | 5,000 draws, seed 20300907, 2022–2039; 2030 Robotaxi miles mean 558.4B, middle 50% 414.6B–679.7B in the checked browser |
| Input edit and rerun | Participation changed to 31%; previous values stayed visible until the worker completed, then the result changed |
| Cancellation | Cancelled a 5,000-draw run through 2050; the previous 100-draw result and its metadata remained visible |
| Chart position | Document Y position before and during rerun was 175.9735px, differing only by floating-point rounding |
| Dialog sizing | Operating ranges and Run settings both measured 1080×760px at 1280×900 |
| Focus and keyboard | Escape closed the editor and restored focus to Advanced assumptions; arrow keys changed the native participation slider |
| Import UI | Invalid `yearsToSimulate: null` stayed in the editor with an error. Valid partial JSON changed the horizon/draw count and disabled VMT without changing the old result until rerun |
| Horizon and coverage | A 2034 selection clamped to 2032 after the shorter run; the disabled VMT view showed its enable action |
| Mobile | Checked 390×844, including date fields and custom steppers; main document client/scroll widths both 375px, with no horizontal overflow |
| Production console | No browser errors in the checked flow |

Export file delivery remains unverified. The in-app browser did not produce a download event in two attempts. The implementation creates a native download link and revokes its object URL after the click has had time to complete. Confirm file delivery in a regular browser before release. Configuration serialization and parsing passed their round-trip regression.

The build also reports an existing parent-directory package-lock warning. It completes successfully. No production deployment was made.

## Captures

- [Desktop](assets/ui-motion-desktop.jpg)
- [Mobile](assets/ui-motion-mobile.jpg)

The earlier proposal and audit remain as design history. This page records the implemented behavior and the limits of the verification.
