import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { parseConfiguration } from "./configuration";
import { THESIS_CONFIG, UPDATED_CONFIG } from "./data";
import { runSimulation, validateConfig } from "./simulation";
import { ACTUAL_PRODUCTION, PREDICTION_CHANGES, updatedUsVmt } from "./updated-prediction";

/** Paths of every leaf value that differs between two settings objects. */
function differences(before: unknown, after: unknown, path = ""): string[] {
  if (before && after && typeof before === "object" && typeof after === "object") {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    return [...keys].flatMap((key) =>
      differences((before as Record<string, unknown>)[key], (after as Record<string, unknown>)[key], path ? `${path}.${key}` : key),
    );
  }
  return Object.is(before, after) ? [] : [path];
}

const lastAverage = (series: { average: number[] }) => series.average.at(-1)!;

describe("updated prediction", () => {
  it("is valid and survives export and import", () => {
    expect(validateConfig(UPDATED_CONFIG)).toEqual([]);
    expect(parseConfiguration(JSON.stringify(UPDATED_CONFIG))).toEqual(UPDATED_CONFIG);
    expect(() => parseConfiguration('{"vmt":{"milesTable":"2030"}}')).toThrow(/milesTable/);
  });

  it("explains every number that differs from the thesis, and nothing else", () => {
    const changed = differences(THESIS_CONFIG, UPDATED_CONFIG);
    const covered = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}.`);
    const prefixes = PREDICTION_CHANGES.flatMap((change) => change.covers);
    expect(changed.filter((path) => !prefixes.some((prefix) => covered(path, prefix)))).toEqual([]);
    expect(prefixes.filter((prefix) => !changed.some((path) => covered(path, prefix)))).toEqual([]);
    for (const change of PREDICTION_CHANGES) {
      expect(change.read(UPDATED_CONFIG), change.label).not.toBe(change.read(THESIS_CONFIG));
      expect(change.sources.length, change.label).toBeGreaterThan(0);
    }
  });

  it("uses Tesla's real production for the years that have happened", () => {
    const result = runSimulation({ ...UPDATED_CONFIG, numSimulations: 50, yearsToSimulate: 2026 });
    for (const [year, cars] of Object.entries(ACTUAL_PRODUCTION)) {
      const index = result.years.indexOf(Number(year));
      expect(Math.abs(result.production.p25[index] - cars)).toBeLessThan(10);
      expect(Math.abs(result.production.p75[index] - cars)).toBeLessThan(10);
    }
    expect(result.robotaxiMiles.average.every((miles) => miles === 0)).toBe(true);
  });

  it("divides by the newer US miles only in the updated prediction", () => {
    expect(updatedUsVmt(2026)).toBe(3336747);
    const share = (config: typeof UPDATED_CONFIG) => lastAverage(runSimulation({ ...config, numSimulations: 200 }).usPercentageVmt!);
    const old = { ...UPDATED_CONFIG, vmt: THESIS_CONFIG.vmt };
    expect(share(UPDATED_CONFIG) / share(old)).toBeCloseTo(3290254.949843101 / updatedUsVmt(2039), 6);
  });

  it("keeps the published thesis settings and headline result", () => {
    expect(createHash("sha256").update(JSON.stringify(THESIS_CONFIG)).digest("hex")).toBe("e95256ff92d9277d98a7caee756c6678a737bfac1826ecf0e4254143e35dc08c");
    expect(lastAverage(runSimulation(THESIS_CONFIG).usPercentageVmt!)).toBeCloseTo(0.1706, 4);
  });
});
