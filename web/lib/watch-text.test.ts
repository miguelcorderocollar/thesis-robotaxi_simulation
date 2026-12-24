import { describe, expect, it } from "vitest";
import { simulateUsShare, THESIS_CHOICES } from "./us-share";
import { amount, beyondThesis, inHundred, isChanged } from "./watch-text";

describe("what the film says", () => {
  it("shows the thesis result as cars out of 100", () => {
    const thesis = simulateUsShare(THESIS_CHOICES);
    expect(amount(inHundred(thesis, 2022))).toBe("under 1");
    expect(inHundred(thesis, 2039)).toBe(17);
    expect([inHundred(thesis, 2039, "p25"), inHundred(thesis, 2039, "p75")]).toEqual([12, 21]);
  });

  it("says when a choice is outside what the thesis considered", () => {
    expect(isChanged(THESIS_CHOICES)).toBe(false);
    expect(isChanged({ owners: 0.35, hours: 10.5 })).toBe(true);
    expect(beyondThesis({ owners: 0.4, hours: 16 })).toBe("");
    expect(beyondThesis({ owners: 0.2, hours: 6 })).toBe("");
    expect(beyondThesis({ owners: 0.9, hours: 16 })).toBe("It never assumed over 40% of owners sharing.");
    expect(beyondThesis({ owners: 0.1, hours: 4 })).toBe(
      "It never assumed under 20% of owners sharing or under 6 hours a day.",
    );
  });
});
