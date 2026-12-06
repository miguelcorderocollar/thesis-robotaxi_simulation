# Sensitivity analysis method

> **Scope.** Everything here describes how the *model* responds under the 2021 thesis assumptions ("Thesis reference" configuration). These are properties of the model, not real-world forecasts or claims about what will drive a real robotaxi network.

The question is: *which assumptions does each headline result depend on most?* The analysis is precomputed into [`web/data/sensitivity.json`](../web/data/sensitivity.json) for the Insights page (issue #13).

## Method in one sentence

For each assumption, we ask how consistently a higher sampled value goes with a higher result across 20,000 simulated futures (Spearman rank correlation, −1 to +1), and how much the average result differs between the futures where that assumption was in its lowest fifth and those where it was in its highest fifth.

## What is computed

1. Run the unchanged engine (`runSimulationDraws` in `web/lib/simulation.ts`, the same random stream and arithmetic as `runSimulation`) for 20,000 draws, in four batches of 5,000 with seeds `seed`, `seed + 1`, … Every assumption is sampled independently in each draw.
2. For each reporting year (2025, 2030, 2039) form one value per draw for each of 21 **factors**:

   | Group | Factors | Per-draw value |
   |---|---|---|
   | Operating (10) | participation, hours/day, days/week, miles/hour, paid occupancy, price/mile, price/mile Asia, platform fee, costs/mile, car lifespan | The sampled value (drawn once per draw). |
   | Production growth (1) | All yearly growth assumptions together | Cumulative production from 2022 to the reporting year relative to 2021 production, ∑ₜ ∏ₛ≤ₜ (1 + gₛ). The fleet is built from cars produced in every year so far, so this is the quantity the model uses; it determines the fleet up to retirements (ρ = 1.00 with fleet in 2025 and 2030). |
   | Regional mix (5) | One per region | Mean of that region's **raw** share draws (before the per-year normalization) from 2022 to the reporting year. Raw draws are what the user's ranges control and are independent across regions; normalized shares are not (they sum to 1). |
   | Deployment (5) | One per region | The sampled launch date. |

3. For each output (Robotaxi miles, platform revenue, fleet in service, CO₂ saved, US VMT share) and year:
   - **ρ (rho)**: Spearman rank correlation between the factor and the output, with an approximate standard error (Bonett & Wright variance of atanh ρ, mapped back by the delta method).
   - **Low / high**: the mean output over the 20% of draws with the lowest and highest factor values. This is the tornado bar; it is read straight from the same run, so it already averages over all other uncertainty.
   - **Rank R²**: R² of a linear regression of the output's ranks on all 21 factor ranks: the share of the output's rank variation that additive, rank-linear effects of these factor summaries explain. 1 − R² is what the per-factor view leaves out: interactions, effects that are monotone but not linear in rank, and detail lost by summarizing grouped inputs.

"Fleet in service" is the model's total Tesla fleet (all cars, not only those in the network).

## Why this method

| Candidate | Verdict |
|---|---|
| One-at-a-time swings (shift one input to its low/high case, rerun) | Easy to read, but needs an arbitrary "low case" for grouped inputs. Setting every year's growth to its low case at once makes growth look far more uncertain than the model says, because the model draws each year independently. It also measures effects only around the reference point. |
| **Rank correlation from one Monte Carlo run** (chosen) | Uses the model's own joint uncertainty, handles groups through a natural summary, is invariant to the skewed and multiplicative output scales, and costs one run. The model's inputs are sampled independently, so ρ² is roughly each factor's share of rank variation, and ∑ρ² ≈ rank R² (0.87–0.94 for the usage outputs, 0.97–1.00 for fleet). The per-factor view therefore covers most, though not all, of each output's variation. |
| Variance-based (Sobol) indices | Affordable (Saltelli's estimator needs N × (k + 2) = 23N engine draws for k = 21 factors), but harder to explain in one sentence and noisier for small effects at a similar budget. It would separate interactions from the other parts of 1 − R², which this method cannot. A possible follow-up. |

The tornado low/high means give the size of the effect in the output's own units, which ρ does not.

## How to read it

- **ρ ≈ +0.6**: higher values of this assumption fairly reliably go with higher results. ρ ≈ 0: no detectable monotone link.
- **ρ²** approximates the share of the output's spread (in ranks) that this assumption alone explains. Hours per day at ρ = 0.59 explains about a third of the spread in 2030 miles.
- **Low → high**: "In the simulated futures where participation was in its lowest fifth, 2030 Robotaxi miles averaged 442 bn; in its highest fifth, 675 bn."
- Factors with |ρ| within about three standard errors of each other (≈ ±0.03 at 20,000 draws) are statistically tied; their order is not meaningful.

## Top drivers in the thesis reference

Seed 20300907, 20,000 draws. Drivers with |ρ| ≥ 0.1, at most four. Values in brackets are the mean output over the lowest and highest fifth of draws for that factor.

Years are **model years** computed from the 2021 assumptions; 2025 is now in the past and these values are not estimates of what happened. Nothing in this table is a forecast. Drivers within about ±0.03 of each other are statistical ties (for example, Europe's launch date and miles per hour in 2025).

| Output | Year | Mean | Rank R² | Top drivers: ρ (mean in lowest → highest fifth of draws) |
|---|---|---|---|---|
| Robotaxi miles | 2025 | 96 bn mi | 0.90 | 1. Hours per day: +0.55 (69 → 125 bn mi)<br>2. Paid occupancy: +0.40 (75 → 116 bn mi)<br>3. Network participation: +0.39 (76 → 116 bn mi)<br>4. Launch date: Europe: −0.34 (108 → 77 bn mi) |
| Platform revenue | 2025 | $27 bn | 0.90 | 1. Hours per day: +0.48 ($19 → $35 bn)<br>2. Platform fee: +0.38 ($21 → $33 bn)<br>3. Paid occupancy: +0.34 ($21 → $32 bn)<br>4. Network participation: +0.34 ($21 → $32 bn) |
| Fleet in service | 2025 | 13.9 M | 1.00 | 1. Production growth: +1.00 (12.7 → 15.1 M) |
| CO₂ saved | 2025 | 20 Mt | 0.90 | 1. Hours per day: +0.53 (14 → 26 Mt)<br>2. Launch date: Europe: −0.42 (23 → 14 Mt)<br>3. Paid occupancy: +0.38 (15 → 24 Mt)<br>4. Network participation: +0.37 (15 → 24 Mt) |
| US VMT share | 2025 | 1.2% | 0.87 | 1. Hours per day: +0.58 (0.8% → 1.5%)<br>2. Paid occupancy: +0.42 (0.9% → 1.4%)<br>3. Network participation: +0.41 (0.9% → 1.4%)<br>4. Miles per hour: +0.35 (1.0% → 1.4%) |
| Robotaxi miles | 2030 | 560 bn mi | 0.93 | 1. Hours per day: +0.59 (402 → 726 bn mi)<br>2. Paid occupancy: +0.42 (439 → 672 bn mi)<br>3. Network participation: +0.42 (442 → 675 bn mi)<br>4. Miles per hour: +0.36 (460 → 657 bn mi) |
| Platform revenue | 2030 | $155 bn | 0.93 | 1. Hours per day: +0.51 ($111 → $201 bn)<br>2. Platform fee: +0.41 ($120 → $192 bn)<br>3. Network participation: +0.36 ($122 → $187 bn)<br>4. Paid occupancy: +0.36 ($122 → $187 bn) |
| Fleet in service | 2030 | 69.3 M | 1.00 | 1. Production growth: +1.00 (60.3 → 79.0 M) |
| CO₂ saved | 2030 | 116 Mt | 0.93 | 1. Hours per day: +0.59 (83 → 151 Mt)<br>2. Paid occupancy: +0.42 (91 → 139 Mt)<br>3. Network participation: +0.42 (92 → 140 Mt)<br>4. Miles per hour: +0.36 (95 → 136 Mt) |
| US VMT share | 2030 | 5.7% | 0.93 | 1. Hours per day: +0.59 (4.1% → 7.3%)<br>2. Paid occupancy: +0.42 (4.4% → 6.8%)<br>3. Network participation: +0.42 (4.5% → 6.8%)<br>4. Miles per hour: +0.36 (4.6% → 6.6%) |
| Robotaxi miles | 2039 | 1,708 bn mi | 0.94 | 1. Hours per day: +0.57 (1,227 → 2,214 bn mi)<br>2. Network participation: +0.41 (1,351 → 2,066 bn mi)<br>3. Paid occupancy: +0.41 (1,341 → 2,054 bn mi)<br>4. Miles per hour: +0.35 (1,402 → 2,006 bn mi) |
| Platform revenue | 2039 | $473 bn | 0.93 | 1. Hours per day: +0.49 ($340 → $613 bn)<br>2. Platform fee: +0.40 ($365 → $585 bn)<br>3. Network participation: +0.35 ($374 → $572 bn)<br>4. Paid occupancy: +0.35 ($373 → $572 bn) |
| Fleet in service | 2039 | 211.5 M | 0.97 | 1. Production growth: +0.87 (177.5 → 248.2 M)<br>2. Car lifespan: +0.46 (192.6 → 230.1 M) |
| CO₂ saved | 2039 | 354 Mt | 0.94 | 1. Hours per day: +0.57 (255 → 460 Mt)<br>2. Network participation: +0.41 (280 → 429 Mt)<br>3. Paid occupancy: +0.41 (278 → 426 Mt)<br>4. Miles per hour: +0.34 (291 → 416 Mt) |
| US VMT share | 2039 | 17.1% | 0.93 | 1. Hours per day: +0.57 (12.3% → 22.2%)<br>2. Network participation: +0.41 (13.5% → 20.7%)<br>3. Paid occupancy: +0.41 (13.4% → 20.6%)<br>4. Miles per hour: +0.34 (14.0% → 20.1%) |

Production growth is fifth for miles, CO₂ and VMT share in 2030 and 2039 (ρ ≈ 0.26–0.31). Platform fee and prices have no effect on miles, CO₂ or VMT share; costs per mile affect no headline output (they only enter owner economics).

### Findings worth noting

- **Hours per day leads every usage-based output**, ahead of network participation, the lever the conservative and aggressive presets change. This comes from how the 2021 inputs were specified: its 8–13 h lower/upper band is the widest relative to its centre of the operating inputs (6–16 h only sets the cut-off points). A narrower hours band in the thesis would have produced a different ranking.
- **Production growth matters much less for usage than for fleet size.** Each year's growth is drawn independently, so high and low years partly cancel; operating inputs are drawn once per future and act on every year. A model where growth stayed high or low for a whole future would make growth far more influential. This is a consequence of the model's independence assumption, not evidence that growth is unimportant.
- **Regional production mix barely matters.** Total fleet does not depend on the mix at all (the model only reallocates the same cars), and miles, revenue and CO₂ show |ρ| < 0.03. The largest effect is the US share on US VMT share, ρ = +0.05 in 2025 falling to +0.03 by 2039: statistically real but explaining well under 1% of the spread. The 2021 inputs give each region a fairly narrow share range, which is enough to explain this; using normalized, production-weighted shares instead raises the US effect only from 0.05 to 0.09. The conclusion holds either way, but the cause has not been isolated.
- **Launch dates matter only while launch windows are open.** In 2025 Europe's launch date is the second driver of CO₂ saved (Europe has the largest per-mile gain and a wide window). Every launch window closes by 1 January 2030 at the latest, so from 2030 launch dates have no detectable effect (|ρ| < 0.02). Again a consequence of the 2021 deployment windows, not a general property of robotaxi networks.
- **Platform fee outranks price per mile for revenue** (0.41 vs about 0.29). The ranges are not the reason (price per mile is, if anything, slightly wider relative to its centre). The fee applies to revenue in every region, while price per mile only applies outside China and APAC, which use their own Asia price.

## Stability across seeds

`npm run sensitivity` reruns the analysis with seeds 20300907, 20301907 and 20302907 (20,000 draws each) and stores the comparison in the JSON:

- Largest |Δρ| between any two of the three seeds (all three pairs × 15 output-years × 21 factors = 945 comparisons): **0.032**. The largest difference in standard-error units is 3.2, consistent with sampling noise over 945 comparisons.
- **No ranking disagreements**: no two drivers (|ρ| ≥ 0.1) swapped order when their gap exceeded three combined standard errors. The only swaps are statistical ties: participation vs paid occupancy, and in 2025 Europe's launch date vs miles per hour or participation.

The unit tests repeat this at 3,000 draws per seed (max |Δρ| ≤ 0.12, standardized ≤ 4.5, no disagreements). At that size the standard error of ρ is at most about 0.018.

## Limitations

- **Correlation, not causation, but within a model.** Because the inputs are sampled independently and the model is deterministic given them, a non-zero ρ reflects a real dependence in the model. It still says nothing about the real world, and correlated real-world assumptions (for example, higher prices lowering occupancy) are not represented.
- **Monotone, additive view.** ρ captures monotone effects. Interactions (miles are a product of utilization, participation and fleet), threshold effects (launch dates switch availability on) and non-linear effects are not attributed to individual factors. 1 − rank R² (0.06–0.13 for the usage outputs) bounds everything the per-factor view misses, without saying which of these it is. It is largest in 2025, where launch-date thresholds matter.
- **Depends on the input ranges.** Importance scales with how wide each range is. A wide range of a small effect can outrank a narrow range of a large effect. Changing the ranges changes the ranking.
- **Truncation.** Inputs are normals truncated at min/max; the analysis uses the truncated distributions as sampled, so tail behaviour beyond min/max is not explored.
- **Grouped factors use a summary.** Growth is summarized by cumulative production and regional mix by the mean raw share. Effects that depend on the timing within those years are not separated, and any effect the summary misses ends up in 1 − R².
- **Fixed constants are not assessed.** Emission factors, GDP, productivity and the VMT forecast are constants in the reference configuration, so they cannot appear as drivers.

## Reproducing

```bash
cd web
npm run sensitivity   # writes data/sensitivity.json (about 1 minute)
npx vitest run lib/sensitivity.test.ts
```

The script needs Node.js 24 or later (built-in TypeScript type stripping and `module.registerHooks`; `scripts/resolve-ts.mjs` resolves the app's extensionless imports). The JSON records the method, seed, draw count, batch size, reporting years, a SHA-256 hash of the configuration (excluding seed and draw count) and the generation time. Results are deterministic for a given configuration and seed; only `generatedAt` changes between runs.
