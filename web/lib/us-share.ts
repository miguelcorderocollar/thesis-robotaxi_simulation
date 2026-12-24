import { DEFAULT_CONFIG } from "./data";
import { runSimulation } from "./simulation";
import type { DistributionRange, ScenarioSeries, SimulationConfig } from "./types";

/** What a visitor can change: the middle of two of the model's ranges. */
export interface Choices {
  /** Share of Tesla owners who let their car work, 0 to 1. */
  owners: number;
  /** Hours a day each of those cars is out working. */
  hours: number;
}

/** Robotaxi share of all miles driven in the US, by year, 0 to 1. */
export interface UsShare {
  years: number[];
  share: ScenarioSeries;
  /** Teslas on US roads, by year. */
  teslas: number[];
}

const OWNERS = DEFAULT_CONFIG.generalInputs["Network Participation"];
const HOURS = DEFAULT_CONFIG.generalInputs["Hours/day"];

const middle = ({ bear, bull }: DistributionRange) => Number(((bear + bull) / 2).toFixed(6));

export const THESIS_CHOICES: Choices = { owners: middle(OWNERS), hours: middle(HOURS) };

/** The lowest and highest values the thesis considered. */
export const THESIS_LIMITS = {
  owners: { min: OWNERS.min, max: OWNERS.max },
  hours: { min: HOURS.min, max: HOURS.max },
};

/** The thesis range moved to a new middle, as wide as before, within 0 and `ceiling`. */
function moveRange(range: DistributionRange, to: number, ceiling: number): DistributionRange {
  const shift = to - middle(range);
  if (Math.abs(shift) < 1e-9) return range;
  const move = (value: number) => Math.min(ceiling, Math.max(0, value + shift));
  return { min: move(range.min), bear: move(range.bear), bull: move(range.bull), max: move(range.max) };
}

export function configFor({ owners, hours }: Choices): SimulationConfig {
  return {
    ...DEFAULT_CONFIG,
    generalInputs: {
      ...DEFAULT_CONFIG.generalInputs,
      "Network Participation": moveRange(OWNERS, owners, 1),
      "Hours/day": moveRange(HOURS, hours, 24),
    },
  };
}

function run(choices: Choices, numSimulations = DEFAULT_CONFIG.numSimulations): UsShare {
  const result = runSimulation({ ...configFor(choices), numSimulations });
  return { years: result.years, share: result.usPercentageVmt!, teslas: result.regionalFleet.USA.average };
}

export function simulateUsShare(choices: Choices): UsShare {
  return run(choices);
}

const QUICK_DRAWS = 1000;

/**
 * A faster `simulateUsShare` for while a slider moves. Fewer draws are off by
 * about the same proportion whatever the choices are, so each result is
 * corrected by how far the quick thesis run is from the full one.
 */
export function createQuickUsShare(): (choices: Choices) => UsShare {
  const full = run(THESIS_CHOICES);
  const quick = run(THESIS_CHOICES, QUICK_DRAWS);
  return (choices) => {
    const result = run(choices, QUICK_DRAWS);
    const correct = (key: keyof ScenarioSeries) =>
      result.share[key].map((value, year) => (quick.share[key][year] === 0 ? value : (value * full.share[key][year]) / quick.share[key][year]));
    return { ...result, teslas: full.teslas, share: { average: correct("average"), p25: correct("p25"), p75: correct("p75") } };
  };
}
