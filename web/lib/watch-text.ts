import { THESIS_CHOICES, THESIS_LIMITS, type Choices, type UsShare } from "./us-share";

/** Whole cars out of 100, which is also whole miles out of every 100. */
export function inHundred(result: UsShare, year: number, line: "average" | "p25" | "p75" = "average"): number {
  const value = result.share[line][result.years.indexOf(year)];
  return Math.min(100, Math.max(0, Math.round(value * 100)));
}

export const amount = (cars: number) => (cars === 0 ? "under 1" : String(cars));

export const isChanged = (choices: Choices) =>
  choices.owners !== THESIS_CHOICES.owners || choices.hours !== THESIS_CHOICES.hours;

/** Says so when a choice is one the thesis never considered. */
export function beyondThesis({ owners, hours }: Choices): string {
  const { owners: ownerLimits, hours: hourLimits } = THESIS_LIMITS;
  const parts: string[] = [];
  if (owners > ownerLimits.max) parts.push(`over ${Math.round(ownerLimits.max * 100)}% of owners sharing`);
  if (owners < ownerLimits.min) parts.push(`under ${Math.round(ownerLimits.min * 100)}% of owners sharing`);
  if (hours > hourLimits.max) parts.push(`over ${hourLimits.max} hours a day`);
  if (hours < hourLimits.min) parts.push(`under ${hourLimits.min} hours a day`);
  return parts.length ? `It never assumed ${parts.join(" or ")}.` : "";
}
