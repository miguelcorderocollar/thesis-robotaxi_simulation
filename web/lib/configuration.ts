import {
  DEFAULT_CONFIG,
  PRESETS,
  REGIONS,
  THESIS_CONFIG,
  UPDATED_CONFIG,
} from "./data";
import { validateConfig } from "./simulation";
import type {
  DeploymentRange,
  DistributionRange,
  GeneralInputKey,
  ImpactConfig,
  Region,
  SimulationConfig,
} from "./types";

/** "base" is the 2021 thesis; conservative and aggressive vary it. */
export type ScenarioPreset = "updated" | "base" | "conservative" | "aggressive";

/** The starting point that matches DEFAULT_CONFIG. */
export const DEFAULT_PRESET: ScenarioPreset =
  DEFAULT_CONFIG === THESIS_CONFIG ? "base" : "updated";

const RANGE_FIELDS = ["min", "bear", "bull", "max"] as const;
const DATE_FIELDS = ["min", "bear", "bull", "max"] as const;
const GENERAL_INPUT_KEYS = Object.keys(
  THESIS_CONFIG.generalInputs,
) as GeneralInputKey[];
const CONFIG_KEYS = new Set([
  "yearsToSimulate",
  "numSimulations",
  "seed",
  "daysPerWeek",
  "hoursPerDay",
  "milesPerHour",
  "occupancyPct",
  "networkParticipation",
  "carLifespan",
  "pricePerMile",
  "pricePerMileAsia",
  "platformFee",
  "costsPerMile",
  "growth",
  "generalInputs",
  "growthByYear",
  "regionalDistribution",
  "regionalShares",
  "deploymentDates",
  "impact",
  "vmt",
]);

const SCALAR_FOR_INPUT: Record<GeneralInputKey, keyof SimulationConfig> = {
  "Price/Mile": "pricePerMile",
  "Price/Mile Asia": "pricePerMileAsia",
  "Costs/Mile": "costsPerMile",
  "Platform fee": "platformFee",
  "Hours/day": "hoursPerDay",
  "Days/week": "daysPerWeek",
  "Miles/hour": "milesPerHour",
  "% ocupacy": "occupancyPct",
  "Network Participation": "networkParticipation",
  "Car Lifespan": "carLifespan",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function hasOwn(value: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function cloneConfig(config: SimulationConfig): SimulationConfig {
  return structuredClone(config);
}

function addUnknownFieldErrors(
  value: Record<string, unknown>,
  allowed: readonly string[] | Set<string>,
  path: string,
  errors: string[],
): void {
  for (const key of Object.keys(value)) {
    const isAllowed =
      allowed instanceof Set ? allowed.has(key) : allowed.includes(key);
    if (!isAllowed) errors.push(`${path}.${key} is not a supported setting.`);
  }
}

function mergeRange(
  defaults: DistributionRange,
  value: unknown,
  path: string,
  errors: string[],
): DistributionRange {
  if (!isRecord(value)) {
    errors.push(
      `${path} must be an object with min, bear, bull, and max values.`,
    );
    return { ...defaults };
  }
  addUnknownFieldErrors(value, RANGE_FIELDS, path, errors);
  const result = { ...defaults };
  for (const key of RANGE_FIELDS) {
    if (!hasOwn(value, key)) continue;
    const candidate = value[key];
    if (typeof candidate !== "number" || !Number.isFinite(candidate)) {
      errors.push(`${path}.${key} must be a finite number.`);
    } else {
      result[key] = candidate;
    }
  }
  return result;
}

function mergeGeneralInputs(
  defaults: SimulationConfig["generalInputs"],
  value: unknown,
  errors: string[],
): SimulationConfig["generalInputs"] {
  if (!isRecord(value)) {
    errors.push("generalInputs must be an object.");
    return structuredClone(defaults);
  }
  addUnknownFieldErrors(value, GENERAL_INPUT_KEYS, "generalInputs", errors);
  const result = structuredClone(defaults);
  for (const key of GENERAL_INPUT_KEYS) {
    if (hasOwn(value, key)) {
      result[key] = mergeRange(
        defaults[key],
        value[key],
        `generalInputs.${key}`,
        errors,
      );
    }
  }
  return result;
}

function mergeYearRanges(
  defaults: SimulationConfig["growthByYear"],
  value: unknown,
  errors: string[],
): SimulationConfig["growthByYear"] {
  if (!isRecord(value)) {
    errors.push("growthByYear must be an object keyed by year.");
    return structuredClone(defaults);
  }
  const result = structuredClone(defaults);
  for (const [year, range] of Object.entries(value)) {
    if (!/^\d{4}$/.test(year) || Number(year) < 2022 || Number(year) > 2050) {
      errors.push(`growthByYear.${year} must use a year from 2022 to 2050.`);
      continue;
    }
    result[year] = mergeRange(
      defaults[year] ?? defaults["2039"],
      range,
      `growthByYear.${year}`,
      errors,
    );
  }
  return result;
}

function mergeRegionalRanges(
  defaults: SimulationConfig["regionalDistribution"],
  value: unknown,
  errors: string[],
): SimulationConfig["regionalDistribution"] {
  if (!isRecord(value)) {
    errors.push("regionalDistribution must be an object keyed by region.");
    return structuredClone(defaults);
  }
  addUnknownFieldErrors(value, REGIONS, "regionalDistribution", errors);
  const result = structuredClone(defaults);
  for (const region of REGIONS) {
    if (hasOwn(value, region)) {
      result[region] = mergeRange(
        defaults[region],
        value[region],
        `regionalDistribution.${region}`,
        errors,
      );
    }
  }
  return result;
}

function mergeRegionalShares(
  defaults: SimulationConfig["regionalShares"],
  value: unknown,
  errors: string[],
): SimulationConfig["regionalShares"] {
  if (!isRecord(value)) {
    errors.push("regionalShares must be an object keyed by region.");
    return { ...defaults };
  }
  addUnknownFieldErrors(value, REGIONS, "regionalShares", errors);
  const result = { ...defaults };
  for (const region of REGIONS) {
    if (!hasOwn(value, region)) continue;
    const candidate = value[region];
    if (typeof candidate !== "number" || !Number.isFinite(candidate)) {
      errors.push(`regionalShares.${region} must be a finite number.`);
    } else {
      result[region] = candidate;
    }
  }
  return result;
}

function mergeDates(
  defaults: SimulationConfig["deploymentDates"],
  value: unknown,
  errors: string[],
): SimulationConfig["deploymentDates"] {
  if (!isRecord(value)) {
    errors.push("deploymentDates must be an object keyed by region.");
    return structuredClone(defaults);
  }
  addUnknownFieldErrors(value, REGIONS, "deploymentDates", errors);
  const result = structuredClone(defaults);
  for (const region of REGIONS) {
    if (!hasOwn(value, region)) continue;
    const dates = value[region];
    const path = `deploymentDates.${region}`;
    if (!isRecord(dates)) {
      errors.push(
        `${path} must be an object with min, bear, bull, and max dates.`,
      );
      continue;
    }
    addUnknownFieldErrors(dates, DATE_FIELDS, path, errors);
    for (const key of DATE_FIELDS) {
      if (!hasOwn(dates, key)) continue;
      if (typeof dates[key] !== "string") {
        errors.push(`${path}.${key} must be a date string.`);
      } else {
        result[region][key] = dates[key] as string;
      }
    }
  }
  return result;
}

function mergeNumberRecord(
  defaults: Record<string, number>,
  value: unknown,
  path: string,
  allowedKeys: readonly string[],
  errors: string[],
): Record<string, number> {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object of finite numbers.`);
    return { ...defaults };
  }
  addUnknownFieldErrors(value, allowedKeys, path, errors);
  const result = { ...defaults };
  for (const key of allowedKeys) {
    if (!hasOwn(value, key)) continue;
    const candidate = value[key];
    if (typeof candidate !== "number" || !Number.isFinite(candidate)) {
      errors.push(`${path}.${key} must be a finite number.`);
    } else {
      result[key] = candidate;
    }
  }
  return result;
}

function mergeImpact(
  defaults: ImpactConfig,
  value: unknown,
  errors: string[],
): ImpactConfig {
  const path = "impact";
  if (!isRecord(value)) {
    errors.push("impact must be an object.");
    return structuredClone(defaults);
  }
  const impactKeys = Object.keys(defaults);
  addUnknownFieldErrors(value, impactKeys, path, errors);
  const result = structuredClone(defaults);
  const scalarKeys = [
    "alaCostPerGallon",
    "usaMpg",
    "carsUsa",
    "avgMilesCar",
    "hoursInYear",
  ] as const;
  for (const key of scalarKeys) {
    if (!hasOwn(value, key)) continue;
    const candidate = value[key];
    if (typeof candidate !== "number" || !Number.isFinite(candidate)) {
      errors.push(`${path}.${key} must be a finite number.`);
    } else {
      result[key] = candidate;
    }
  }

  if (hasOwn(value, "co2PerMile")) {
    const raw = value.co2PerMile;
    if (!isRecord(raw)) {
      errors.push(`${path}.co2PerMile must be an object keyed by region.`);
    } else {
      const resultByRegion = structuredClone(result.co2PerMile);
      addUnknownFieldErrors(
        raw,
        Object.keys(defaults.co2PerMile),
        `${path}.co2PerMile`,
        errors,
      );
      for (const region of Object.keys(
        defaults.co2PerMile,
      ) as (keyof typeof defaults.co2PerMile)[]) {
        if (!hasOwn(raw, region)) continue;
        const entry = raw[region];
        const entryPath = `${path}.co2PerMile.${region}`;
        if (!isRecord(entry)) {
          errors.push(`${entryPath} must contain finite ice and ev values.`);
          continue;
        }
        addUnknownFieldErrors(entry, ["ice", "ev"], entryPath, errors);
        for (const vehicle of ["ice", "ev"] as const) {
          if (!hasOwn(entry, vehicle)) continue;
          const candidate = entry[vehicle];
          if (typeof candidate !== "number" || !Number.isFinite(candidate)) {
            errors.push(`${entryPath}.${vehicle} must be a finite number.`);
          } else {
            resultByRegion[region][vehicle] = candidate;
          }
        }
      }
      result.co2PerMile = resultByRegion;
    }
  }

  for (const key of [
    "co2Produced",
    "productivityPerHour",
    "gdpByRegion",
  ] as const) {
    if (!hasOwn(value, key)) continue;
    const defaultRecord = defaults[key] as Record<string, number>;
    const allowed =
      key === "co2Produced" ? Object.keys(defaults.co2Produced) : REGIONS;
    const merged = mergeNumberRecord(
      defaultRecord,
      value[key],
      `${path}.${key}`,
      allowed,
      errors,
    );
    (result as unknown as Record<string, unknown>)[key] = merged;
  }
  return result;
}

function syncScalarAliases(config: SimulationConfig): SimulationConfig {
  for (const key of GENERAL_INPUT_KEYS) {
    const scalar = SCALAR_FOR_INPUT[key];
    (config as unknown as Record<string, unknown>)[scalar] =
      config.generalInputs[key].bear;
  }
  return config;
}

export function createScenario(preset: ScenarioPreset): SimulationConfig {
  if (preset === "updated") return cloneConfig(UPDATED_CONFIG);
  const config = cloneConfig(THESIS_CONFIG);
  if (preset !== "base") {
    const scenario = PRESETS[preset];
    config.generalInputs["Network Participation"] = {
      ...scenario.generalInputs!["Network Participation"],
    };
    config.growth = { ...scenario.growth! };
    config.growthByYear = Object.fromEntries(
      Object.keys(config.growthByYear).map((year) => [
        year,
        { ...config.growth },
      ]),
    );
  }
  return syncScalarAliases(config);
}

export function updateLowerAssumption(
  config: SimulationConfig,
  key: GeneralInputKey,
  value: number,
): SimulationConfig {
  if (!Number.isFinite(value)) {
    throw new RangeError("Lower assumption must be a finite number.");
  }
  const currentRange = config.generalInputs[key];
  if (
    !currentRange ||
    !Number.isFinite(currentRange.min) ||
    !Number.isFinite(currentRange.bull) ||
    currentRange.min > currentRange.bull
  ) {
    throw new RangeError(`${key} range must have finite, ordered endpoints.`);
  }
  const next = cloneConfig(config);
  next.generalInputs[key] = {
    ...currentRange,
    bear: Math.min(currentRange.bull, Math.max(currentRange.min, value)),
  };
  return syncScalarAliases(next);
}

export function parseConfiguration(json: string): SimulationConfig {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (error) {
    throw new Error(
      error instanceof Error ? error.message : "Configuration JSON is invalid.",
    );
  }
  if (!isRecord(parsed)) {
    throw new Error("Configuration must be a JSON object.");
  }

  const errors: string[] = [];
  addUnknownFieldErrors(parsed, CONFIG_KEYS, "configuration", errors);
  // Files saved before the updated prediction may be partial, so gaps still
  // fill from the thesis and those files keep giving the same result.
  const config = cloneConfig(THESIS_CONFIG);
  const numericKeys = Object.keys(config).filter(
    (key) => typeof config[key as keyof SimulationConfig] === "number",
  ) as (keyof SimulationConfig)[];
  for (const key of numericKeys) {
    if (!hasOwn(parsed, key)) continue;
    const candidate = parsed[key];
    if (typeof candidate !== "number" || !Number.isFinite(candidate)) {
      errors.push(`${key} must be a finite number.`);
    } else {
      (config as unknown as Record<string, unknown>)[key] = candidate;
    }
  }

  if (hasOwn(parsed, "growth")) {
    config.growth = mergeRange(config.growth, parsed.growth, "growth", errors);
  }
  if (hasOwn(parsed, "generalInputs")) {
    config.generalInputs = mergeGeneralInputs(
      config.generalInputs,
      parsed.generalInputs,
      errors,
    );
  }
  if (hasOwn(parsed, "growthByYear")) {
    config.growthByYear = mergeYearRanges(
      config.growthByYear,
      parsed.growthByYear,
      errors,
    );
  }
  if (hasOwn(parsed, "regionalDistribution")) {
    config.regionalDistribution = mergeRegionalRanges(
      config.regionalDistribution,
      parsed.regionalDistribution,
      errors,
    );
  }
  if (hasOwn(parsed, "regionalShares")) {
    config.regionalShares = mergeRegionalShares(
      config.regionalShares,
      parsed.regionalShares,
      errors,
    );
  }
  if (hasOwn(parsed, "deploymentDates")) {
    config.deploymentDates = mergeDates(
      config.deploymentDates,
      parsed.deploymentDates,
      errors,
    );
  }
  if (hasOwn(parsed, "impact")) {
    config.impact = mergeImpact(config.impact, parsed.impact, errors);
  }
  if (hasOwn(parsed, "vmt")) {
    const value = parsed.vmt;
    if (!isRecord(value)) {
      errors.push("vmt must be an object.");
    } else {
      addUnknownFieldErrors(value, ["enabled", "arimaOrder", "milesTable"], "vmt", errors);
      if (hasOwn(value, "enabled")) {
        if (typeof value.enabled !== "boolean") {
          errors.push("vmt.enabled must be a boolean.");
        } else {
          config.vmt.enabled = value.enabled;
        }
      }
      if (hasOwn(value, "milesTable")) {
        if (value.milesTable !== "2026") {
          errors.push('vmt.milesTable must be "2026" or left out.');
        } else {
          config.vmt.milesTable = value.milesTable;
        }
      }
      if (hasOwn(value, "arimaOrder")) {
        if (
          !Array.isArray(value.arimaOrder) ||
          value.arimaOrder.length !== 3 ||
          !value.arimaOrder.every(
            (entry) => typeof entry === "number" && Number.isSafeInteger(entry),
          )
        ) {
          errors.push("vmt.arimaOrder must contain three integers.");
        } else {
          config.vmt.arimaOrder = value.arimaOrder as [number, number, number];
        }
      }
    }
  }

  for (const key of GENERAL_INPUT_KEYS) {
    const scalar = SCALAR_FOR_INPUT[key];
    const suppliedRange = isRecord(parsed.generalInputs)
      ? parsed.generalInputs[key]
      : undefined;
    const rangeHasBear =
      isRecord(suppliedRange) && hasOwn(suppliedRange, "bear");
    if (hasOwn(parsed, scalar) && !rangeHasBear) {
      const candidate = parsed[scalar];
      if (typeof candidate === "number" && Number.isFinite(candidate)) {
        config.generalInputs[key] = {
          ...config.generalInputs[key],
          bear: candidate,
        };
      }
    }
  }
  syncScalarAliases(config);

  if (errors.length > 0) throw new Error(errors.join(" "));
  const validationErrors = validateConfig(config);
  if (validationErrors.length > 0) throw new Error(validationErrors.join(" "));
  return config;
}
