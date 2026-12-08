import { describe, expect, it } from "vitest";
import { cloneConfig } from "./clone-config";
import { DEFAULT_CONFIG } from "./data";

describe("cloneConfig", () => {
  it("deep-copies without sharing nested objects", () => {
    const copy = cloneConfig(DEFAULT_CONFIG);
    expect(copy).toEqual(DEFAULT_CONFIG);
    expect(copy.generalInputs).not.toBe(DEFAULT_CONFIG.generalInputs);
    expect(copy.vmt.arimaOrder).not.toBe(DEFAULT_CONFIG.vmt.arimaOrder);
    expect(copy.impact.co2PerMile.USA).not.toBe(
      DEFAULT_CONFIG.impact.co2PerMile.USA,
    );
  });
});
