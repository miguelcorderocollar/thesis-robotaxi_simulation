import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, PRESETS, THESIS_CONFIG, UPDATED_CONFIG } from "./data";
import {
  createScenario,
  DEFAULT_PRESET,
  parseConfiguration,
  updateLowerAssumption,
  type ScenarioPreset,
} from "./configuration";
import { validateConfig } from "./simulation";
import type { GeneralInputKey, SimulationConfig } from "./types";

const scalarForInput: Record<GeneralInputKey, keyof SimulationConfig> = {
  "Price/Mile": "pricePerMile",
  "Price/Mile Asia": "pricePerMileAsia",
  "Costs/Mile": "costsPerMile",
  "Platform fee": "platformFee",
  "Hours/day": "hoursPerDay",
  "Days/week": "daysPerWeek",
  "Miles/hour": "milesPerHour",
  "% ocupacy": "occupancyPct",
  "Network Participation": "networkParticipation",
  "Car Lifespan": "carLifespan",
};

function parsePartial(value: unknown): SimulationConfig {
  return parseConfiguration(JSON.stringify(value));
}

describe("configuration helpers", () => {
  it("rejects invalid JSON, wrong root shapes, and malformed nested values", () => {
    expect(() => parseConfiguration("{")).toThrow();
    expect(() => parseConfiguration("null")).toThrow(/JSON object/);
    expect(() => parseConfiguration("[]")).toThrow(/JSON object/);
    expect(() => parseConfiguration('{"unexpected":true}')).toThrow(
      /not a supported setting/,
    );
    expect(() => parseConfiguration('{"generalInputs":null}')).toThrow(
      /generalInputs must be an object/,
    );
    expect(() =>
      parseConfiguration('{"regionalDistribution":{"USA":[]}}'),
    ).toThrow(/must be an object/);
    expect(() =>
      parseConfiguration('{"deploymentDates":{"USA":{"bear":4}}}'),
    ).toThrow(/date string/);
    expect(() => parseConfiguration('{"impact":{"carsUsa":null}}')).toThrow(
      /finite number/,
    );
    expect(() => parseConfiguration('{"numSimulations":1e400}')).toThrow(
      /finite number/,
    );
  });

  it("rejects invalid run settings and malformed ranges before returning a config", () => {
    for (const json of [
      '{"numSimulations":49}',
      '{"numSimulations":50.5}',
      '{"numSimulations":5001}',
      '{"yearsToSimulate":2022.5}',
      '{"yearsToSimulate":2051}',
      '{"seed":1.5}',
      '{"generalInputs":{"Hours/day":{"bear":"eight"}}}',
      '{"growthByYear":{"2040":{"min":0.3,"bear":0.2}}}',
      '{"deploymentDates":{"USA":{"min":"31/02/2024"}}}',
    ]) {
      expect(() => parseConfiguration(json)).toThrow();
    }

    expect(
      validateConfig({ ...THESIS_CONFIG, numSimulations: Number.NaN }),
    ).toContain("numSimulations must be a finite number.");
  });

  it("deep-merges partial supported settings and keeps thesis regional defaults", () => {
    const config = parsePartial({
      hoursPerDay: 9,
      growthByYear: { "2022": { bear: 0.6 }, "2040": { bear: 0.02 } },
      regionalDistribution: { Canada: { bear: 0.009 } },
      regionalShares: { USA: THESIS_CONFIG.regionalShares.USA + 0.001 },
      deploymentDates: { USA: { bear: "02/07/2023" } },
      impact: {
        co2PerMile: { USA: { ice: 420 } },
        productivityPerHour: { Canada: 60 },
      },
      vmt: { enabled: false },
    });

    expect(config.hoursPerDay).toBe(9);
    expect(config.generalInputs["Hours/day"]).toEqual({
      ...THESIS_CONFIG.generalInputs["Hours/day"],
      bear: 9,
    });
    expect(config.growthByYear["2022"]).toEqual({
      ...THESIS_CONFIG.growthByYear["2022"],
      bear: 0.6,
    });
    expect(config.growthByYear["2040"]).toEqual({
      ...THESIS_CONFIG.growthByYear["2039"],
      bear: 0.02,
    });
    expect(config.regionalDistribution.Canada).toEqual({
      ...THESIS_CONFIG.regionalDistribution.Canada,
      bear: 0.009,
    });
    expect(config.regionalDistribution.USA).toEqual(
      THESIS_CONFIG.regionalDistribution.USA,
    );
    expect(config.regionalShares.USA).toBe(
      THESIS_CONFIG.regionalShares.USA + 0.001,
    );
    expect(config.deploymentDates.USA).toEqual({
      ...THESIS_CONFIG.deploymentDates.USA,
      bear: "02/07/2023",
    });
    expect(config.deploymentDates.Canada).toEqual(
      THESIS_CONFIG.deploymentDates.Canada,
    );
    expect(config.impact.co2PerMile.USA).toEqual({
      ...THESIS_CONFIG.impact.co2PerMile.USA,
      ice: 420,
    });
    expect(config.impact.productivityPerHour.Canada).toBe(60);
    expect(config.vmt.enabled).toBe(false);
  });

  it("uses an explicit range Bear over a conflicting scalar alias", () => {
    const config = parsePartial({
      hoursPerDay: 9,
      generalInputs: { "Hours/day": { bear: 10 } },
    });

    expect(config.generalInputs["Hours/day"].bear).toBe(10);
    expect(config.hoursPerDay).toBe(10);
  });

  it("round-trips a complete edited configuration without resetting advanced values", () => {
    const edited = createScenario("aggressive");
    edited.seed = 91;
    edited.numSimulations = 250;
    edited.yearsToSimulate = 2031;
    edited.deploymentDates.Europe.bear = "01/09/2024";
    edited.impact.productivityPerHour.Canada = 59;
    edited.generalInputs["Price/Mile Asia"].bear = 0.7;
    edited.pricePerMileAsia = 0.7;
    edited.vmt.enabled = false;
    expect(parseConfiguration(JSON.stringify(edited))).toEqual(edited);
  });

  it("canonicalizes all ten imported scalar aliases to their range Bear", () => {
    for (const [key, scalar] of Object.entries(scalarForInput) as [
      GeneralInputKey,
      keyof SimulationConfig,
    ][]) {
      const range = THESIS_CONFIG.generalInputs[key];
      const value = (range.min + range.bull) / 2;
      const config = parsePartial({ [scalar]: value });

      expect(config.generalInputs[key]).toEqual({ ...range, bear: value });
      expect(config[scalar]).toBe(value);
    }
  });

  it("creates complete preset configurations and preserves base annual ranges", () => {
    const presets: ScenarioPreset[] = ["base", "conservative", "aggressive"];
    for (const preset of presets) {
      const config = createScenario(preset);
      expect(validateConfig(config)).toEqual([]);
      expect(config.deploymentDates).toEqual(THESIS_CONFIG.deploymentDates);
      expect(config.regionalDistribution).toEqual(
        THESIS_CONFIG.regionalDistribution,
      );
      expect(config.regionalShares).toEqual(THESIS_CONFIG.regionalShares);
      for (const [key, scalar] of Object.entries(scalarForInput) as [
        GeneralInputKey,
        keyof SimulationConfig,
      ][]) {
        expect(config[scalar]).toBe(config.generalInputs[key].bear);
      }
    }

    expect(createScenario("base")).toEqual(THESIS_CONFIG);
    expect(createScenario("updated")).toEqual(UPDATED_CONFIG);
    expect(createScenario(DEFAULT_PRESET)).toEqual(DEFAULT_CONFIG);
    for (const preset of ["conservative", "aggressive"] as const) {
      const config = createScenario(preset);
      const expected = PRESETS[preset];
      expect(config.networkParticipation).toBe(expected.networkParticipation);
      expect(config.growth).toEqual(expected.growth);
      expect(
        new Set(
          Object.values(config.growthByYear).map((range) =>
            JSON.stringify(range),
          ),
        ).size,
      ).toBe(1);
    }
    expect(createScenario("base").growthByYear).toEqual(
      THESIS_CONFIG.growthByYear,
    );
  });

  it("updates any lower assumption without changing endpoints or regional dates", () => {
    for (const key of Object.keys(scalarForInput) as GeneralInputKey[]) {
      const original = THESIS_CONFIG.generalInputs[key];
      const next = updateLowerAssumption(
        THESIS_CONFIG,
        key,
        original.max + 100,
      );
      const updated = next.generalInputs[key];
      expect(updated).toEqual({ ...original, bear: original.bull });
      expect(next[scalarForInput[key]]).toBe(original.bull);
      expect(next.deploymentDates).toEqual(THESIS_CONFIG.deploymentDates);
      expect(THESIS_CONFIG.generalInputs[key]).toEqual(original);
    }

    const lowerClamped = updateLowerAssumption(THESIS_CONFIG, "Hours/day", -1);
    expect(lowerClamped.generalInputs["Hours/day"].bear).toBe(
      THESIS_CONFIG.generalInputs["Hours/day"].min,
    );
    expect(() =>
      updateLowerAssumption(THESIS_CONFIG, "Hours/day", Number.NaN),
    ).toThrow(/finite number/);
  });
});
