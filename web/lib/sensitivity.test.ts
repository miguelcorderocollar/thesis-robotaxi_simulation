import { describe, expect, it } from "vitest";
import { createScenario } from "./configuration";
import {
  compareSensitivity,
  rank,
  runSensitivity,
  spearman,
  type OutputSensitivity,
  type SensitivityOutputKey,
  type SensitivityResult,
} from "./sensitivity";
import { runSimulation, runSimulationDraws } from "./simulation";

const reference = createScenario("base");
const TIMEOUT = 60_000;

function find(result: SensitivityResult, output: SensitivityOutputKey, year: number): OutputSensitivity {
  const entry = result.outputs.find((item) => item.output === output && item.year === year);
  if (!entry) throw new Error(`Missing ${output}@${year}`);
  return entry;
}

function factor(entry: OutputSensitivity, id: string) {
  const match = entry.factors.find((item) => item.factorId === id);
  if (!match) throw new Error(`Missing factor ${id}`);
  return match;
}

function position(entry: OutputSensitivity, id: string): number {
  return entry.factors.findIndex((item) => item.factorId === id);
}

describe("rank statistics", () => {
  it("averages tied ranks", () => {
    expect(Array.from(rank([3, 1, 3, 2]))).toEqual([3.5, 1, 3.5, 2]);
  });

  it("scores any monotone relationship as ±1 and a constant as 0", () => {
    const x = [0.1, 0.5, 1, 2, 4, 8];
    expect(spearman(x, x.map((value) => Math.exp(value)))).toBeCloseTo(1, 12);
    expect(spearman(x, x.map((value) => -(value ** 3)))).toBeCloseTo(-1, 12);
    expect(spearman(x, x.map(() => 7))).toBe(0);
  });
});

describe("per-draw engine access", () => {
  it("returns draws whose means match the published summary exactly", () => {
    const config = { ...reference, numSimulations: 300, seed: 11 };
    const summary = runSimulation(config);
    const draws = runSimulationDraws(config);
    const mean = (matrix: Float64Array[], year: number) => matrix.reduce((sum, row) => sum + row[year], 0) / matrix.length;
    for (const key of ["robotaxiMiles", "revenue", "fleet", "co2Saved"] as const) {
      summary[key].average.forEach((value, year) => expect(mean(draws.outputs[key], year)).toBeCloseTo(value, 6));
    }
    summary.usPercentageVmt!.average.forEach((value, year) => expect(mean(draws.outputs.usPercentageVmt!, year)).toBeCloseTo(value, 12));
    expect(draws.inputs.operating["Network Participation"]).toHaveLength(300);
  });
});

describe("sensitivity analysis on the thesis reference", () => {
  const result = runSensitivity(reference, { seed: 20300907, draws: 4000, batchSize: 2000, reportingYears: [2025, 2030, 2039] });

  it("is deterministic for a fixed seed", () => {
    const small = { seed: 5, draws: 600, batchSize: 250, reportingYears: [2030] };
    expect(runSensitivity(reference, small)).toEqual(runSensitivity(reference, small));
    expect(runSensitivity(reference, { ...small, seed: 6 })).not.toEqual(runSensitivity(reference, small));
  }, TIMEOUT);

  it("covers every headline output at each reporting year", () => {
    expect(result.outputs.map((entry) => `${entry.output}@${entry.year}`)).toEqual([
      "robotaxiMiles@2025", "revenue@2025", "fleet@2025", "co2Saved@2025", "usPercentageVmt@2025",
      "robotaxiMiles@2030", "revenue@2030", "fleet@2030", "co2Saved@2030", "usPercentageVmt@2030",
      "robotaxiMiles@2039", "revenue@2039", "fleet@2039", "co2Saved@2039", "usPercentageVmt@2039",
    ]);
    for (const entry of result.outputs) {
      expect(entry.factors).toHaveLength(result.factors.length);
      // Monotone additive rank effects explain most of the variation.
      expect(entry.rankRegressionR2).toBeGreaterThan(0.85);
    }
  });

  it("ranks utilization and participation high for miles", () => {
    for (const year of [2030, 2039]) {
      const miles = find(result, "robotaxiMiles", year);
      const topFour = miles.factors.slice(0, 4).map((item) => item.factorId).sort();
      expect(topFour).toEqual(["hours-day", "miles-hour", "network-participation", "ocupacy"]);
      const participation = factor(miles, "network-participation");
      expect(participation.rho).toBeGreaterThan(0.3);
      expect(participation.highMean).toBeGreaterThan(participation.lowMean * 1.2);
    }
  });

  it("puts pricing and the platform fee into revenue but not into miles", () => {
    const revenue = find(result, "revenue", 2030);
    const miles = find(result, "robotaxiMiles", 2030);
    expect(factor(revenue, "platform-fee").rho).toBeGreaterThan(0.3);
    expect(factor(revenue, "price-mile").rho).toBeGreaterThan(0.2);
    for (const id of ["platform-fee", "price-mile"]) {
      const entry = factor(miles, id);
      expect(Math.abs(entry.rho)).toBeLessThan(4 * entry.rhoStandardError);
    }
  });

  it("finds no dependence where the model has none", () => {
    // Costs per mile only enter owner economics, never a headline output.
    for (const entry of result.outputs) {
      const costs = factor(entry, "costs-mile");
      expect(Math.abs(costs.rho)).toBeLessThan(4 * costs.rhoStandardError);
      expect(position(entry, "costs-mile")).toBeGreaterThan(5);
    }
    // Total fleet is production growth and lifespan only: regional mix
    // reallocates the same cars and operating inputs never touch the fleet.
    for (const year of [2025, 2030, 2039]) {
      const fleet = find(result, "fleet", year);
      expect(fleet.factors[0].factorId).toBe("production-growth");
      for (const entry of fleet.factors.filter((item) => !["production-growth", "car-lifespan"].includes(item.factorId))) {
        expect(Math.abs(entry.rho)).toBeLessThan(4 * entry.rhoStandardError);
      }
    }
    expect(factor(find(result, "fleet", 2039), "car-lifespan").rho).toBeGreaterThan(0.3);
  });

  it("lets launch dates matter only while a launch window is still open", () => {
    // Later launches mean fewer miles; Europe's window is wide and its
    // grid gains the most CO₂ per mile. Every window closes by 2029.
    const early = find(result, "co2Saved", 2025);
    expect(factor(early, "launch-europe").rho).toBeLessThan(-0.3);
    expect(factor(find(result, "usPercentageVmt", 2025), "launch-usa").rho).toBeLessThan(-0.05);
    for (const year of [2030, 2039]) {
      for (const entry of result.outputs.filter((item) => item.year === year)) {
        for (const launch of entry.factors.filter((item) => item.factorId.startsWith("launch-"))) {
          expect(Math.abs(launch.rho)).toBeLessThan(4 * launch.rhoStandardError);
        }
      }
    }
  });

  it("gives an assumption with no spread exactly zero", () => {
    const fixed = structuredClone(reference);
    fixed.generalInputs["Network Participation"] = { min: 0.3, bear: 0.3, bull: 0.3, max: 0.3 };
    const entry = find(runSensitivity(fixed, { seed: 1, draws: 500, reportingYears: [2030] }), "robotaxiMiles", 2030);
    const participation = factor(entry, "network-participation");
    expect(participation.rho).toBe(0);
    expect(participation.lowMean).toBe(participation.highMean);
  }, TIMEOUT);
});

describe("stability across seeds", () => {
  it("agrees within Monte Carlo error", () => {
    // At 3,000 draws the standard error of rho is at most 1/sqrt(2997) ≈ 0.018,
    // so the difference between two seeds has SE ≤ 0.026. Across ~630
    // comparisons the largest standardized difference of pure noise is about
    // 3.5; 4.5 leaves room without hiding real instability, and 0.12 is 4.5
    // times the largest SE in absolute terms.
    const runs = [1, 1001, 2001].map((seed) =>
      runSensitivity(reference, { seed, draws: 3000, batchSize: 3000, reportingYears: [2030, 2039] }),
    );
    const stability = compareSensitivity(runs);
    expect(stability.maxStandardizedDifference).toBeLessThan(4.5);
    expect(stability.maxAbsRhoDifference).toBeLessThan(0.12);
    expect(stability.rankingDisagreements).toEqual([]);
  }, TIMEOUT);
});
