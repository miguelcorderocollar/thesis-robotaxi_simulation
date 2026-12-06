import { describe, expect, it } from "vitest";
import { niceTicks } from "./ticks";

describe("niceTicks", () => {
  it("rounds the issue example to 500B steps", () => {
    const { ticks, min, max } = niceTicks(0, 2.2e12, 5);
    expect(ticks).toEqual([0, 5e11, 1e12, 1.5e12, 2e12, 2.5e12]);
    expect(min).toBe(0);
    expect(max).toBe(2.5e12);
  });

  it("uses 1, 2, 2.5 and 5 steps only", () => {
    const mantissa = (step: number) =>
      Number((step / 10 ** Math.floor(Math.log10(step))).toPrecision(6));
    for (const top of [3, 7, 9.3, 13, 47, 88, 120, 930, 12_345, 6.1e9]) {
      for (const count of [3, 4, 5, 6]) {
        const { step } = niceTicks(0, top, count);
        expect([1, 2, 2.5, 5]).toContain(mantissa(step));
      }
    }
  });

  it("covers the data: bottom <= min and top >= max", () => {
    for (const [min, max] of [
      [0, 1],
      [0, 0.37],
      [-0.04, 0.12],
      [-950, 40],
      [3.2, 3.9],
      [0, 1.234e15],
    ]) {
      const { min: bottom, max: top, ticks } = niceTicks(min, max, 5);
      expect(bottom).toBeLessThanOrEqual(min);
      expect(top).toBeGreaterThanOrEqual(max);
      expect(ticks[0]).toBe(bottom);
      expect(ticks.at(-1)).toBe(top);
    }
  });

  it("keeps tick spacing even and free of float noise", () => {
    const { ticks } = niceTicks(0, 0.55, 5);
    expect(ticks).toEqual([0, 0.2, 0.4, 0.6]);
  });

  it("aims for about four to five ticks, three on narrow charts", () => {
    for (const top of [1.3, 17, 240, 5.1e6, 9.9e11]) {
      expect(niceTicks(0, top, 5).ticks.length).toBeGreaterThanOrEqual(4);
      expect(niceTicks(0, top, 5).ticks.length).toBeLessThanOrEqual(6);
      expect(niceTicks(0, top, 3).ticks.length).toBeGreaterThanOrEqual(3);
      expect(niceTicks(0, top, 3).ticks.length).toBeLessThanOrEqual(4);
    }
  });

  it("includes zero when the data crosses it", () => {
    const { ticks } = niceTicks(-0.03, 0.1, 5);
    expect(ticks).toContain(0);
  });

  it("handles flat and empty data", () => {
    expect(niceTicks(0, 0, 5).ticks[0]).toBe(0);
    const flat = niceTicks(5, 5, 5);
    expect(flat.min).toBeLessThanOrEqual(5);
    expect(flat.max).toBeGreaterThanOrEqual(5);
    expect(flat.ticks.length).toBeGreaterThan(1);
  });
});
