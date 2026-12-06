import { formatCompact, formatDollars, formatPercent } from "../../lib/format";
import type { ScenarioSeries, SimulationResult } from "../../lib/types";

export type MetricKey =
  | "miles"
  | "fleet"
  | "production"
  | "discontinued"
  | "milesPerCar"
  | "vmt"
  | "revenue"
  | "co2"
  | "cars"
  | "pollution"
  | "hours"
  | "years"
  | "gdp";

export function yearIndex(result: SimulationResult, year: number): number {
  const index = result.years.indexOf(year);
  return index >= 0 ? index : Math.max(0, result.years.length - 1);
}

export function getMetric(
  result: SimulationResult,
  metric: MetricKey,
): {
  title: string;
  unit: string;
  color: string;
  series: ScenarioSeries | null;
  formatter: (value: number) => string;
} {
  switch (metric) {
    case "revenue":
      return {
        title: "Tesla platform revenue",
        unit: "USD / year",
        color: "#7bc7a4",
        series: result.revenue,
        formatter: formatDollars,
      };
    case "fleet":
      return {
        title: "Tesla fleet in service",
        unit: "vehicles in service",
        color: "#77a8d7",
        series: result.fleet,
        formatter: formatCompact,
      };
    case "production":
      return {
        title: "Tesla production",
        unit: "vehicles / year",
        color: "#8aaed2",
        series: result.production,
        formatter: formatCompact,
      };
    case "discontinued":
      return {
        title: "Vehicles retired",
        unit: "vehicles / year",
        color: "#657f9a",
        series: result.discontinued,
        formatter: formatCompact,
      };
    case "milesPerCar":
      return {
        title: "Miles per participating car",
        unit: "miles / car / year",
        color: "#9da7df",
        series: result.milesPerCar,
        formatter: formatCompact,
      };
    case "co2":
      return {
        title: "CO₂ avoided",
        unit: "tonnes / year",
        color: "#e9b86b",
        series: result.co2Saved,
        formatter: formatCompact,
      };
    case "cars":
      return {
        title: "Cars displaced",
        unit: "vehicles / year",
        color: "#cf8de1",
        series: result.carsDisplaced,
        formatter: formatCompact,
      };
    case "pollution":
      return {
        title: "US pollution savings",
        unit: "USD / year",
        color: "#d67fa5",
        series: result.pollutionSavings,
        formatter: formatDollars,
      };
    case "hours":
      return {
        title: "Hours unlocked",
        unit: "hours / year",
        color: "#6cc4cc",
        series: result.hoursSaved,
        formatter: formatCompact,
      };
    case "years":
      return {
        title: "Person-years unlocked",
        unit: "person-years / year",
        color: "#6fa4a6",
        series: result.yearsSaved,
        formatter: formatCompact,
      };
    case "gdp":
      return {
        title: "Potential GDP",
        unit: "USD / year",
        color: "#d99d77",
        series: result.extraGdp,
        formatter: formatDollars,
      };
    case "vmt":
      return {
        title: "US VMT share",
        unit: "annual share",
        color: "#b3c777",
        series: result.usPercentageVmt,
        formatter: formatPercent,
      };
    default:
      return {
        title: "Robotaxi miles",
        unit: "miles / year",
        color: "#cc0000",
        series: result.robotaxiMiles,
        formatter: formatCompact,
      };
  }
}

export const metricItems: {
  key: MetricKey;
  label: string;
  note: string;
  category: "Network" | "Economics" | "Impact";
}[] = [
  {
    key: "miles",
    label: "Robotaxi miles",
    note: "network demand",
    category: "Network",
  },
  {
    key: "fleet",
    label: "Fleet in service",
    note: "vehicles",
    category: "Network",
  },
  {
    key: "production",
    label: "Production",
    note: "vehicles built",
    category: "Network",
  },
  {
    key: "discontinued",
    label: "Retirements",
    note: "vehicles retired",
    category: "Network",
  },
  {
    key: "milesPerCar",
    label: "Miles per car",
    note: "operating intensity",
    category: "Network",
  },
  { key: "vmt", label: "US VMT share", note: "coverage", category: "Network" },
  {
    key: "revenue",
    label: "Platform revenue",
    note: "Tesla economics",
    category: "Economics",
  },
  { key: "co2", label: "CO₂ avoided", note: "emissions", category: "Impact" },
  {
    key: "cars",
    label: "Cars displaced",
    note: "mobility",
    category: "Impact",
  },
  {
    key: "pollution",
    label: "Pollution savings",
    note: "US externality",
    category: "Impact",
  },
  { key: "hours", label: "Hours unlocked", note: "time", category: "Impact" },
  {
    key: "years",
    label: "Person-years",
    note: "time conversion",
    category: "Impact",
  },
  {
    key: "gdp",
    label: "Potential GDP",
    note: "productivity",
    category: "Impact",
  },
];

export function metricDescription(metric: MetricKey) {
  if (metric === "fleet")
    return "Surviving Tesla vehicle stock. Participation and deployment availability are applied later when calculating network miles.";
  if (metric === "revenue")
    return "Modeled Tesla platform revenue from miles, fares and platform fees. Owner revenue is shown separately below.";
  if (metric === "co2")
    return "Annual avoided CO₂ covers USA, Europe and China. Other regions are not modeled.";
  if (["cars", "pollution", "vmt"].includes(metric))
    return "US measure only. Values describe the selected year under the completed run assumptions.";
  if (metric === "milesPerCar")
    return "Annual operating intensity per participating vehicle. This assumption is time-invariant, so the timeline is flat.";
  return "Mean across simulation draws. Dashed boundaries enclose the middle 50% of outcomes, not a confidence interval or a minimum and maximum.";
}
