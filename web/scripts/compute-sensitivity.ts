/**
 * Precomputes the sensitivity analysis for the Insights page.
 *
 *   npm run sensitivity            # writes data/sensitivity.json
 *
 * Uses the "Thesis reference" configuration, a fixed seed and three
 * seed-shifted replicates to report stability. See docs/sensitivity-method.md.
 */
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createScenario } from "../lib/configuration";
import {
  compareSensitivity,
  runSensitivity,
  SENSITIVITY_OUTPUTS,
  type SensitivityResult,
} from "../lib/sensitivity";

const SEED = 20300907;
const DRAWS = 20_000;
const BATCH_SIZE = 5_000;
/** Replicates are offset by more than the batch count so no seed is reused. */
const REPLICATE_SEED_STEP = 1_000;
const REPLICATES = 3;

const config = createScenario("base");
const reportingYears = [2025, 2030, config.yearsToSimulate];
const { seed: _seed, numSimulations: _draws, ...modelAssumptions } = config;
const configHash = createHash("sha256").update(JSON.stringify(modelAssumptions)).digest("hex");

const round = (value: number, digits: number) => Number(value.toPrecision(digits));

const runs: SensitivityResult[] = [];
for (let replicate = 0; replicate < REPLICATES; replicate += 1) {
  const seed = SEED + replicate * REPLICATE_SEED_STEP;
  const started = Date.now();
  runs.push(runSensitivity(config, { seed, draws: DRAWS, batchSize: BATCH_SIZE, reportingYears }));
  console.log(`seed ${seed}: ${DRAWS} draws in ${((Date.now() - started) / 1000).toFixed(1)} s`);
}
const [primary] = runs;
const stability = compareSensitivity(runs);

const output = {
  metadata: {
    method: primary.method,
    description:
      "Spearman rank correlation between each sampled assumption and each output across one Monte Carlo run; low/high are the mean output over the draws where the assumption fell in its lowest/highest fifth.",
    configuration: "Thesis reference",
    configHash: `sha256:${configHash}`,
    configHashCovers: "Every configuration field except seed and numSimulations.",
    seed: primary.seed,
    draws: primary.draws,
    batchSize: primary.batchSize,
    batchSeeds: "Batch k uses seed + k.",
    tailFraction: primary.tailFraction,
    reportingYears: primary.reportingYears,
    generatedAt: new Date().toISOString(),
    caveat:
      "These are properties of the model under the 2021 thesis assumptions, not real-world forecasts.",
    documentation: "docs/sensitivity-method.md",
  },
  outputDefinitions: SENSITIVITY_OUTPUTS,
  factors: primary.factors,
  results: primary.outputs.map((result) => ({
    output: result.output,
    year: result.year,
    mean: round(result.mean, 6),
    rankRegressionR2: round(result.rankRegressionR2, 4),
    factors: result.factors.map((factor) => ({
      factorId: factor.factorId,
      rho: round(factor.rho, 4),
      rhoStandardError: round(factor.rhoStandardError, 3),
      lowMean: round(factor.lowMean, 6),
      highMean: round(factor.highMean, 6),
    })),
  })),
  stability: {
    ...stability,
    maxAbsRhoDifference: round(stability.maxAbsRhoDifference, 4),
    maxStandardizedDifference: round(stability.maxStandardizedDifference, 3),
    drawsPerSeed: DRAWS,
  },
};

const target = fileURLToPath(new URL("../data/sensitivity.json", import.meta.url));
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify(output, null, 2)}\n`);
console.log(`Wrote ${target}`);
console.log(`Stability across seeds ${stability.seeds.join(", ")}: max |Δrho| ${stability.maxAbsRhoDifference.toFixed(4)}, max z ${stability.maxStandardizedDifference.toFixed(2)}, ranking disagreements: ${stability.rankingDisagreements.join("; ") || "none"}; ties: ${stability.ties.join("; ") || "none"}`);
