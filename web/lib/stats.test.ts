import { describe, expect, it } from "vitest";
import { quantile } from "./stats";

describe("quantile", () => {
  it("returns 0 for an empty list", () => {
    expect(quantile([], 0.5)).toBe(0);
  });
  it("interpolates between sorted neighbours", () => {
    expect(quantile([4, 1, 3, 2], 0.5)).toBe(2.5);
    expect(quantile([1, 2, 3], 0.5)).toBe(2);
    expect(quantile([1, 2, 3], 0)).toBe(1);
    expect(quantile([1, 2, 3], 1)).toBe(3);
  });
});
