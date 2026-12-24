import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG } from "./data";
import { runSimulation, validateConfig } from "./simulation";
import { configFor, createQuickUsShare, simulateUsShare, THESIS_CHOICES, THESIS_LIMITS } from "./us-share";

describe("robotaxi share of US driving", () => {
  it("starts from the thesis reference", () => {
    expect(THESIS_CHOICES).toEqual({ owners: 0.3, hours: 10.5 });
    expect(THESIS_LIMITS).toEqual({ owners: { min: 0.2, max: 0.4 }, hours: { min: 6, max: 16 } });
    expect(configFor(THESIS_CHOICES)).toEqual(DEFAULT_CONFIG);
    expect(simulateUsShare(THESIS_CHOICES).share).toEqual(runSimulation(DEFAULT_CONFIG).usPercentageVmt);
  });

  it("moves a range without changing its width", () => {
    const inputs = configFor({ owners: 0.3, hours: 14.5 }).generalInputs;
    expect(inputs["Hours/day"]).toEqual({ min: 10, bear: 12, bull: 17, max: 20 });
    expect(inputs["Network Participation"]).toEqual(DEFAULT_CONFIG.generalInputs["Network Participation"]);
  });

  it("stays valid and close to the full run across the sliders", () => {
    const quick = createQuickUsShare();
    for (const choices of [{ owners: 0.1, hours: 4 }, { owners: 0.6, hours: 10.5 }, { owners: 0.9, hours: 16 }]) {
      expect(validateConfig(configFor(choices))).toEqual([]);
      const [fast, full] = [quick(choices).share, simulateUsShare(choices).share];
      for (const key of ["average", "p25", "p75"] as const) {
        expect(Math.abs(fast[key][17] - full[key][17]), `${choices.owners} ${key}`).toBeLessThan(0.02);
      }
    }
  });
});
