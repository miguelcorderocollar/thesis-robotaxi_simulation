import { describe, expect, it } from "vitest";
import {
  formatAxisTick,
  formatCompact,
  formatDays,
  formatMph,
  formatYears,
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
    expect(formatFarePerMile(0.8)).toBe("$0.80/mi");
    expect(formatOneDecimal(1.26)).toBe("1.3");
  });

  it("uses one fixed-precision formatter per unit", () => {
    expect(formatPercent(0.3)).toBe("30.0%");
    expect(formatPercent(0.3)).not.toContain(" ");
    expect(formatPercent(0.3, 0)).toBe("30%");
    expect(formatFarePerMile(1)).toBe("$1.00/mi");
    expect(formatDays(6.06)).toBe("6.1 days");
    expect(formatDays(7)).toBe("7.0 days");
    expect(formatYears(10.26)).toBe("10.3 years");
    expect(formatHours(10.46)).toBe("10.5 h");
    expect(formatMph(35)).toBe("35.0 mph");
  });

  it("trims trailing zeros on axis ticks only", () => {
    expect(formatAxisTick("$500.0B")).toBe("$500B");
    expect(formatAxisTick("1.0T")).toBe("1T");
    expect(formatAxisTick("$0.0")).toBe("$0");
    expect(formatAxisTick("2.5T")).toBe("2.5T");
    expect(formatAxisTick("25.0%")).toBe("25%");
    expect(formatAxisTick("10.0")).toBe("10");
    expect(formatAxisTick("100")).toBe("100");
  });

  it("formats table cells and runtimes", () => {
    expect(formatTableNumber(38_117_913.366_812)).toBe("38,117,913.3668");
    expect(formatTableNumber(0)).toBe("0");
    expect(formatSeconds(1234)).toBe("1.23s");
  });
});
