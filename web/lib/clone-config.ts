import type { SimulationConfig } from "./types";

export function cloneConfig(config: SimulationConfig): SimulationConfig {
  return {
    ...config,
    growth: { ...config.growth },
    generalInputs: Object.fromEntries(
      Object.entries(config.generalInputs).map(([key, range]) => [
        key,
        { ...range },
      ]),
    ) as SimulationConfig["generalInputs"],
    growthByYear: Object.fromEntries(
      Object.entries(config.growthByYear).map(([year, range]) => [
        year,
        { ...range },
      ]),
    ),
    regionalDistribution: Object.fromEntries(
      Object.entries(config.regionalDistribution).map(([region, range]) => [
        region,
        { ...range },
      ]),
    ) as SimulationConfig["regionalDistribution"],
    regionalShares: { ...config.regionalShares },
    deploymentDates: Object.fromEntries(
      Object.entries(config.deploymentDates).map(([region, dates]) => [
        region,
        { ...dates },
      ]),
    ) as SimulationConfig["deploymentDates"],
    impact: {
      ...config.impact,
      co2PerMile: Object.fromEntries(
        Object.entries(config.impact.co2PerMile).map(([region, values]) => [
          region,
          { ...values },
        ]),
      ) as SimulationConfig["impact"]["co2PerMile"],
      co2Produced: { ...config.impact.co2Produced },
      productivityPerHour: { ...config.impact.productivityPerHour },
      gdpByRegion: { ...config.impact.gdpByRegion },
    },
    vmt: {
      ...config.vmt,
      arimaOrder: [...config.vmt.arimaOrder] as [number, number, number],
    },
  };
}
