import { describe, expect, it } from "vitest";
import {
  formatCompact,
  formatDollars,
  formatFarePerMile,
  formatHours,
  formatOneDecimal,
  formatPercent,
  formatPercentPrecise,
  formatSeconds,
  formatTableNumber,
} from "./format";

describe("number formatters", () => {
  it("compacts magnitudes with a suffix", () => {
    expect(formatCompact(0)).toBe("0.0");
    expect(formatCompact(999)).toBe("999.0");
    expect(formatCompact(1_500)).toBe("1.5k");
    expect(formatCompact(2_340_000)).toBe("2.3M");
    expect(formatCompact(558_400_000_000)).toBe("558.4B");
    expect(formatCompact(1.7e12)).toBe("1.7T");
  });

  it("keeps the sign and honours the digits argument", () => {
    expect(formatCompact(-2_500_000)).toBe("-2.5M");
    expect(formatCompact(1_234_567, 2)).toBe("1.23M");
    expect(formatCompact(12, 0)).toBe("12");
  });

  it("formats dollars on top of the compact format", () => {
    expect(formatDollars(1_250_000)).toBe("$1.3M");
    expect(formatDollars(0)).toBe("$0.0");
  });

  it("formats fractions as percentages", () => {
    expect(formatPercent(0.25)).toBe("25.0%");
    expect(formatPercent(0.0123)).toBe("1.2%");
    expect(formatPercentPrecise(0.0123)).toBe("1.23%");
  });

  it("formats slider displays", () => {
    expect(formatHours(8)).toBe("8.0 h");
    expect(formatFarePerMile(0.8)).toBe("$0.80 / mi");
    expect(formatOneDecimal(1.26)).toBe("1.3");
  });

  it("formats table cells and runtimes", () => {
    expect(formatTableNumber(38_117_913.366_812)).toBe("38,117,913.3668");
    expect(formatTableNumber(0)).toBe("0");
    expect(formatSeconds(1234)).toBe("1.23s");
  });
});
