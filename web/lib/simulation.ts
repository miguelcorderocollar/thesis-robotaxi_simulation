import {
  GROWTH_BY_YEAR,
  HISTORICAL_PRODUCTION,
  IMPACT_CONFIG,
  INPUT_RANGES,
  PRODUCTION_2021_TOTAL,
  REGIONS,
  VMT_JUNE_ROLLING_MEAN,
  YEARS,
} from "./data";
import type {
  DeploymentRange,
  DistributionRange,
  Region,
  ScenarioSeries,
  SimulationConfig,
  SimulationResult,
} from "./types";

/** One value per simulated draw. */
type Draws = Float64Array;
type ProgressCallback = (value: number, label: string) => void;
type Co2Region = "USA" | "Europe" | "China";

const DAY_MS = 86_400_000;

function createSeededRandom(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function normalCdf(value: number): number {
  const sign = value < 0 ? -1 : 1;
  const absolute = Math.abs(value) / Math.sqrt(2);
  const t = 1 / (1 + 0.3275911 * absolute);
  const polynomial =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t -
      0.284496736) *
      t +
      0.254829592) *
      t) *
      Math.exp(-absolute * absolute);
  return 0.5 * (1 + sign * polynomial);
}

function inverseNormalTail(q: number): number {
  const numerator = ((((-0.00778489400243029 * q - 0.322396458041136) * q - 2.40075827716184) * q - 2.54973253934373) * q + 4.37466414146497) * q + 2.93816398269878;
  const denominator = (((0.00778469570904146 * q + 0.32246712907004) * q + 2.445134137143) * q + 3.75440866190742) * q + 1;
  return numerator / denominator;
}

// Acklam's rational approximation avoids rejection loops in the browser.
function inverseNormalCdf(probability: number): number {
  const p = Math.min(1 - 1e-12, Math.max(1e-12, probability));
  const low = 0.02425;
  if (p < low) return inverseNormalTail(Math.sqrt(-2 * Math.log(p)));
  if (p > 1 - low) return -inverseNormalTail(Math.sqrt(-2 * Math.log(1 - p)));
  const q = p - 0.5;
  const r = q * q;
  const numerator = (((((-39.6968302866538 * r + 220.946098424521) * r - 275.928510446969) * r + 138.357751867269) * r - 30.6647980661472) * r + 2.50662827745924) * q;
  const denominator = ((((-54.4760987982241 * r + 161.585836858041) * r - 155.698979859887) * r + 66.8013118877197) * r - 13.2806815528857) * r + 1;
  return numerator / denominator;
}

export function sampleTruncatedNormal(range: DistributionRange, count: number, random: () => number): Draws {
  const mean = (range.bear + range.bull) / 2;
  let sigma = Math.abs(range.bull - mean);
  if (sigma < 1e-10) sigma = Math.abs(range.max - range.min) / 4;
  if (sigma < 1e-10) return new Float64Array(count).fill(mean);
  const a = (range.min - mean) / sigma;
  const b = (range.max - mean) / sigma;
  if (a >= b) return new Float64Array(count).fill((range.min + range.max) / 2);
  const lower = normalCdf(a);
  const upper = normalCdf(b);
  const result = new Float64Array(count);
  for (let index = 0; index < count; index += 1) {
    const probability = lower + random() * (upper - lower);
    result[index] = Math.min(range.max, Math.max(range.min, mean + sigma * inverseNormalCdf(probability)));
  }
  return result;
}

function rangeAround(value: number): DistributionRange {
  return { min: value * 0.8, bear: value * 0.9, bull: value * 1.1, max: value * 1.2 };
}

/**
 * Reorders `values` from `left` onwards so that `values[rank]` is what a full
 * sort would put there, with nothing larger before it or smaller after it.
 */
function selectRank(values: Draws, rank: number, left: number): void {
  let right = values.length - 1;
  while (left < right) {
    const first = values[left];
    const middle = values[(left + right) >> 1];
    const last = values[right];
    const pivot = Math.max(Math.min(first, middle), Math.min(Math.max(first, middle), last));
    let i = left;
    let j = right;
    while (i <= j) {
      while (values[i] < pivot) i += 1;
      while (values[j] > pivot) j -= 1;
      if (i <= j) {
        const swapped = values[i];
        values[i] = values[j];
        values[j] = swapped;
        i += 1;
        j -= 1;
      }
    }
    if (rank <= j) right = j;
    else if (rank >= i) left = i;
    else return;
  }
}

/** Linear-interpolated quantile. Reorders `values`, already partitioned at `left`. */
function selectQuantile(values: Draws, probability: number, left = 0): number {
  const position = (values.length - 1) * probability;
  const lower = Math.floor(position);
  selectRank(values, lower, left);
  if (lower === position) return values[lower];
  let next = values[lower + 1];
  for (let index = lower + 2; index < values.length; index += 1) {
    if (values[index] < next) next = values[index];
  }
  return values[lower] + (next - values[lower]) * (position - lower);
}

/** Collects the mean and quartiles of one year of draws at a time. */
function createSummarizer(count: number): (draws: Draws, series: ScenarioSeries) => void {
  const scratch = new Float64Array(count);
  const firstQuartile = Math.floor((count - 1) * 0.25);
  return (draws, series) => {
    let sum = 0;
    for (let draw = 0; draw < count; draw += 1) {
      scratch[draw] = draws[draw];
      sum += draws[draw];
    }
    series.average.push(sum / count);
    series.p25.push(selectQuantile(scratch, 0.25));
    series.p75.push(selectQuantile(scratch, 0.75, firstQuartile));
  };
}

function emptySeries(): ScenarioSeries {
  return { average: [], p25: [], p75: [] };
}

/** Mean and quartiles scale with the draws; a negative factor swaps the quartiles. */
function scaleSeries(series: ScenarioSeries, factor: number | ((year: number) => number)): ScenarioSeries {
  const scale = typeof factor === "number" ? () => factor : factor;
  const result = emptySeries();
  series.average.forEach((average, year) => {
    const by = scale(year);
    result.average.push(average * by);
    result.p25.push((by < 0 ? series.p75[year] : series.p25[year]) * by);
    result.p75.push((by < 0 ? series.p25[year] : series.p75[year]) * by);
  });
  return result;
}

function byRegion<T>(build: (region: Region) => T): Record<Region, T> {
  return Object.fromEntries(REGIONS.map((region) => [region, build(region)])) as Record<Region, T>;
}

function parseNotebookDate(value: string): number {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
  if (match) {
    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);
    const timestamp = Date.UTC(year, month - 1, day);
    const date = new Date(timestamp);
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      throw new Error(`Invalid deployment date: ${value}`);
    }
    return timestamp;
  }
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) throw new Error(`Invalid deployment date: ${value}`);
  return timestamp;
}

/** The launch year of every draw, and the share of that year left after launch. */
function sampleDeployment(range: DeploymentRange, count: number, random: () => number): { year: Draws; firstYearShare: Draws } {
  const dates = sampleTruncatedNormal(
    { min: parseNotebookDate(range.min), bear: parseNotebookDate(range.bear), bull: parseNotebookDate(range.bull), max: parseNotebookDate(range.max) },
    count,
    random,
  );
  const year = new Float64Array(count);
  const firstYearShare = new Float64Array(count);
  for (let draw = 0; draw < count; draw += 1) {
    const date = new Date(dates[draw]);
    year[draw] = date.getUTCFullYear();
    const dayOfYear = Math.floor((date.getTime() - Date.UTC(year[draw], 0, 1)) / DAY_MS) + 1;
    firstYearShare[draw] = (365 - dayOfYear) / 365;
  }
  return { year, firstYearShare };
}

function operatingRange(config: SimulationConfig, key: keyof SimulationConfig["generalInputs"], fallback: number): DistributionRange {
  return config.generalInputs?.[key] ?? rangeAround(fallback);
}

function forecastUsVmt(year: number): number {
  return VMT_JUNE_ROLLING_MEAN[year] ?? VMT_JUNE_ROLLING_MEAN[2050];
}

export function runSimulation(config: SimulationConfig, onProgress?: ProgressCallback): SimulationResult {
  const started = performance.now();
  const years = YEARS.filter((year) => year <= config.yearsToSimulate);
  const count = config.numSimulations;
  const { impact } = config;
  const random = createSeededRandom(config.seed);
  const sample = (range: DistributionRange) => sampleTruncatedNormal(range, count, random);
  const summarize = createSummarizer(count);

  // The order of the samples below fixes which random numbers each input gets,
  // so changing it changes every seeded result.
  const daysPerWeek = sample(operatingRange(config, "Days/week", config.daysPerWeek));
  const hoursPerDay = sample(operatingRange(config, "Hours/day", config.hoursPerDay));
  const milesPerHour = sample(operatingRange(config, "Miles/hour", config.milesPerHour));
  const occupancy = sample(operatingRange(config, "% ocupacy", config.occupancyPct));
  const networkParticipation = sample(operatingRange(config, "Network Participation", config.networkParticipation));
  const prices = sample(operatingRange(config, "Price/Mile", config.pricePerMile));
  const pricesAsia = sample(operatingRange(config, "Price/Mile Asia", config.pricePerMileAsia));
  const platformFees = sample(operatingRange(config, "Platform fee", config.platformFee));
  const costs = sample(operatingRange(config, "Costs/Mile", config.costsPerMile));
  const lifespan = sample(operatingRange(config, "Car Lifespan", config.carLifespan));
  const growth = years.map((year) => sample(config.growthByYear?.[String(year)] ?? config.growth ?? GROWTH_BY_YEAR[year] ?? GROWTH_BY_YEAR[2039]));
  const shares = byRegion((region) => {
    const range = config.regionalDistribution?.[region] ?? rangeAround(config.regionalShares[region]);
    return years.map(() => sample(range));
  });
  const deployment = byRegion((region) => sampleDeployment(config.deploymentDates[region], count, random));

  onProgress?.(0.26, "Calculating network operations");

  // Regional shares are sampled independently, then normalized to 100%.
  for (let year = 0; year < years.length; year += 1) {
    const columns = REGIONS.map((region) => shares[region][year]);
    for (let draw = 0; draw < count; draw += 1) {
      let total = 0;
      for (const column of columns) total += column[draw];
      for (const column of columns) column[draw] /= total;
    }
  }

  const milesPerCar = new Float64Array(count);
  const ownerRevenue = { nonAsia: new Array<number>(count), asia: new Array<number>(count) };
  for (let draw = 0; draw < count; draw += 1) {
    milesPerCar[draw] = 52 * daysPerWeek[draw] * hoursPerDay[draw] * milesPerHour[draw] * occupancy[draw];
    ownerRevenue.nonAsia[draw] = (prices[draw] * (1 - platformFees[draw]) - costs[draw]) * milesPerCar[draw];
    ownerRevenue.asia[draw] = (pricesAsia[draw] * (1 - platformFees[draw]) - costs[draw]) * milesPerCar[draw];
  }

  const yearlyDraws = () => years.map(() => new Float64Array(count));
  const totals = {
    fleet: yearlyDraws(),
    production: yearlyDraws(),
    discontinued: yearlyDraws(),
    robotaxiMiles: yearlyDraws(),
    revenue: yearlyDraws(),
    co2Saved: yearlyDraws(),
    hoursSaved: yearlyDraws(),
    extraGdp: yearlyDraws(),
  };
  const regionalFleet = byRegion(emptySeries);
  const regionalMiles = byRegion(emptySeries);
  const regionalRevenue = byRegion(emptySeries);
  const regionalHoursSaved = byRegion(emptySeries);
  const co2PerMile = byRegion((region) => {
    const intensity = impact.co2PerMile[region as Co2Region];
    return intensity ? (intensity.ice - intensity.ev) / 1_000_000 : 0;
  });
  const displacementYear = Math.max(0, Math.min(years.length - 1, 2030 - 2022));
  const displacementCoefficient = new Array<number>(count).fill(0);

  // One region and one year at a time, so the buffers stay small and are reused.
  const production = yearlyDraws();
  const fleet = new Float64Array(count);
  const miles = new Float64Array(count);
  const revenue = new Float64Array(count);
  const hours = new Float64Array(count);
  for (const region of REGIONS) {
    const fares = region === "China" || region === "APAC excl China" ? pricesAsia : prices;
    const co2Factor = co2PerMile[region];
    const productivity = impact.productivityPerHour[region] ?? 0;
    const launch = deployment[region];
    fleet.fill(HISTORICAL_PRODUCTION[region]);
    for (let year = 0; year < years.length; year += 1) {
      const calendarYear = years[year];
      const share = shares[region][year];
      const yearGrowth = growth[year];
      const produced = production[year];
      const previousProduced = production[year - 1];
      const previousShare = shares[region][year - 1];
      const totalFleet = totals.fleet[year];
      const totalProduction = totals.production[year];
      const totalDiscontinued = totals.discontinued[year];
      const totalMiles = totals.robotaxiMiles[year];
      const totalRevenue = totals.revenue[year];
      const totalCo2 = totals.co2Saved[year];
      const totalHours = totals.hoursSaved[year];
      const totalGdp = totals.extraGdp[year];
      for (let draw = 0; draw < count; draw += 1) {
        let retired = 0;
        if (year === 0) {
          produced[draw] = PRODUCTION_2021_TOTAL * (1 + yearGrowth[draw]) * share[draw];
        } else {
          // Production is tracked for the whole company, then split by region.
          produced[draw] = (previousProduced[draw] / previousShare[draw]) * (1 + yearGrowth[draw]) * share[draw];
          // A fractional lifespan retires cars from two neighbouring model years.
          const fraction = lifespan[draw] % 1;
          const retiring = year - Math.floor(lifespan[draw]);
          if (retiring >= 0 && retiring <= year) retired += production[retiring][draw] * (1 - fraction);
          if (retiring >= 1 && retiring <= year + 1) retired += production[retiring - 1][draw] * fraction;
        }
        fleet[draw] = fleet[draw] + produced[draw] - retired;

        const launchYear = launch.year[draw];
        const availability = calendarYear < launchYear ? 0 : calendarYear === launchYear ? launch.firstYearShare[draw] : 1;
        miles[draw] = fleet[draw] * milesPerCar[draw] * networkParticipation[draw] * availability;
        revenue[draw] = miles[draw] * fares[draw] * platformFees[draw];
        hours[draw] = miles[draw] / milesPerHour[draw];

        totalFleet[draw] += fleet[draw];
        totalProduction[draw] += produced[draw];
        totalDiscontinued[draw] += retired;
        totalMiles[draw] += miles[draw];
        totalRevenue[draw] += revenue[draw];
        totalCo2[draw] += miles[draw] * co2Factor;
        totalHours[draw] += hours[draw];
        totalGdp[draw] += hours[draw] * productivity;
      }
      summarize(fleet, regionalFleet[region]);
      summarize(miles, regionalMiles[region]);
      summarize(revenue, regionalRevenue[region]);
      summarize(hours, regionalHoursSaved[region]);
      if (region === "USA" && year === displacementYear) {
        for (let draw = 0; draw < count; draw += 1) {
          const networkCars = fleet[draw] * networkParticipation[draw];
          if (networkCars !== 0) displacementCoefficient[draw] = miles[draw] / impact.avgMilesCar / networkCars;
        }
      }
    }
  }

  onProgress?.(0.9, "Summarizing uncertainty bands");

  const summarizeYears = (columns: Draws[]): ScenarioSeries => {
    const series = emptySeries();
    for (const column of columns) summarize(column, series);
    return series;
  };
  const operatingIntensity = summarizeYears([milesPerCar]);
  const hoursSaved = summarizeYears(totals.hoursSaved);
  const regionalCo2Saved = byRegion((region) => scaleSeries(regionalMiles[region], co2PerMile[region]));
  const regionalExtraGdp = byRegion((region) => scaleSeries(regionalHoursSaved[region], impact.productivityPerHour[region] ?? 0));
  const usCo2 = impact.co2PerMile.USA;
  return {
    years,
    sampleSize: count,
    seed: config.seed,
    milesPerCar: {
      average: years.map(() => operatingIntensity.average[0]),
      p25: years.map(() => operatingIntensity.p25[0]),
      p75: years.map(() => operatingIntensity.p75[0]),
    },
    fleet: summarizeYears(totals.fleet),
    production: summarizeYears(totals.production),
    discontinued: summarizeYears(totals.discontinued),
    robotaxiMiles: summarizeYears(totals.robotaxiMiles),
    revenue: summarizeYears(totals.revenue),
    co2Saved: summarizeYears(totals.co2Saved),
    carsDisplaced: scaleSeries(regionalMiles.USA, 1 / impact.avgMilesCar),
    hoursSaved,
    extraGdp: summarizeYears(totals.extraGdp),
    regionalFleet,
    regionalMiles,
    regionalRevenue,
    regionalCo2Saved,
    regionalCo2SavedPercentage: byRegion((region) => scaleSeries(regionalCo2Saved[region], 1 / (impact.co2Produced[region as Co2Region] ?? 1))),
    pollutionSavings: scaleSeries(regionalMiles.USA, ((impact.alaCostPerGallon / impact.usaMpg) * (usCo2.ice - usCo2.ev)) / usCo2.ice),
    yearsSaved: scaleSeries(hoursSaved, 1 / impact.hoursInYear),
    regionalHoursSaved,
    regionalYearsSaved: byRegion((region) => scaleSeries(regionalHoursSaved[region], 1 / impact.hoursInYear)),
    regionalExtraGdp,
    regionalExtraGdpPercentage: byRegion((region) => {
      const gdp = impact.gdpByRegion[region] ?? 0;
      return scaleSeries(regionalExtraGdp[region], gdp === 0 ? 0 : 1 / gdp);
    }),
    ownerRevenue,
    displacementCoefficient,
    usPercentageVmt: config.vmt?.enabled ? scaleSeries(regionalMiles.USA, (year) => 1 / forecastUsVmt(years[year]) / 1_000_000) : null,
    regionShares: config.regionalShares,
    runtimeMs: performance.now() - started,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function rangeIsOrdered(value: unknown): value is DistributionRange {
  if (!isRecord(value)) return false;
  const values = [value.min, value.bear, value.bull, value.max];
  if (!values.every((entry) => typeof entry === "number" && Number.isFinite(entry))) {
    return false;
  }
  const [min, bear, bull, max] = values as number[];
  return min <= bear && bear <= bull && bull <= max;
}

function dateIsOrdered(value: unknown): value is DeploymentRange {
  if (!isRecord(value)) return false;
  const dates = [value.min, value.bear, value.bull, value.max];
  if (!dates.every((entry) => typeof entry === "string")) return false;
  try {
    const timestamps = (dates as string[]).map(parseNotebookDate);
    return timestamps.every(
      (entry, index) => index === 0 || timestamps[index - 1] <= entry,
    );
  } catch {
    return false;
  }
}

function validateRangeRecord(
  value: unknown,
  keys: readonly string[],
  path: string,
  errors: string[],
): void {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object.`);
    return;
  }
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(value, key)) {
      errors.push(`${path}.${key} is missing.`);
    } else if (!rangeIsOrdered(value[key])) {
      errors.push(`${path}.${key} assumptions must be finite and ordered.`);
    }
  }
}

function validateRangeBounds(
  value: unknown,
  min: number,
  max: number,
  path: string,
  errors: string[],
): void {
  if (!rangeIsOrdered(value)) return;
  if (value.min < min || value.max > max) {
    errors.push(`${path} assumptions must stay between ${min} and ${max}.`);
  }
}

function validatePositiveDivisor(
  value: unknown,
  path: string,
  errors: string[],
): void {
  if (typeof value === "number" && Number.isFinite(value) && value <= 0) {
    errors.push(`${path} must be greater than zero because the model divides by it.`);
  }
}

function validateNumericRecord(
  value: unknown,
  requiredKeys: readonly string[],
  allowedKeys: readonly string[],
  path: string,
  errors: string[],
): void {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object of finite numbers.`);
    return;
  }
  for (const key of requiredKeys) {
    if (!Object.prototype.hasOwnProperty.call(value, key)) {
      errors.push(`${path}.${key} is missing.`);
    }
  }
  for (const [key, entry] of Object.entries(value)) {
    if (!allowedKeys.includes(key)) {
      errors.push(`${path}.${key} is not a supported setting.`);
    } else if (typeof entry !== "number" || !Number.isFinite(entry)) {
      errors.push(`${path}.${key} must be a finite number.`);
    }
  }
}

function validateImpact(value: unknown, errors: string[]): void {
  if (!isRecord(value)) {
    errors.push("impact must be an object.");
    return;
  }
  for (const [key, expected] of Object.entries(IMPACT_CONFIG)) {
    if (!(key in value)) {
      errors.push(`impact.${key} is missing.`);
      continue;
    }
    const actual = value[key];
    if (typeof expected === "number") {
      if (typeof actual !== "number" || !Number.isFinite(actual)) {
        errors.push(`impact.${key} must be a finite number.`);
      }
    } else if (key === "co2PerMile") {
      if (!isRecord(actual)) {
        errors.push("impact.co2PerMile must be an object keyed by region.");
      } else {
        for (const region of Object.keys(IMPACT_CONFIG.co2PerMile)) {
          const entry = actual[region];
          if (!isRecord(entry)) {
            errors.push(`impact.co2PerMile.${region} must contain ice and ev values.`);
            continue;
          }
          for (const vehicle of ["ice", "ev"] as const) {
            if (typeof entry[vehicle] !== "number" || !Number.isFinite(entry[vehicle])) {
              errors.push(`impact.co2PerMile.${region}.${vehicle} must be a finite number.`);
            }
          }
        }
      }
    } else {
      const requiredKeys = key === "co2Produced" ? Object.keys(IMPACT_CONFIG.co2Produced) : [];
      validateNumericRecord(actual, requiredKeys, REGIONS, `impact.${key}`, errors);
    }
  }
  for (const key of Object.keys(value)) {
    if (!(key in IMPACT_CONFIG)) errors.push(`impact.${key} is not a supported setting.`);
  }
}

export function validateConfig(config: SimulationConfig): string[] {
  const errors: string[] = [];
  if (!isRecord(config)) return ["Configuration must be an object."];

  const scalarKeys = [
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
  ];
  for (const key of scalarKeys) {
    if (typeof config[key as keyof SimulationConfig] !== "number" || !Number.isFinite(config[key as keyof SimulationConfig])) {
      errors.push(`${key} must be a finite number.`);
    }
  }
  if (!Number.isSafeInteger(config.yearsToSimulate)) {
    errors.push("Simulation end year must be a whole number.");
  } else if (config.yearsToSimulate < 2022 || config.yearsToSimulate > 2050) {
    errors.push("Simulation end year must be between 2022 and 2050.");
  }
  if (!Number.isSafeInteger(config.numSimulations)) {
    errors.push("Monte Carlo draws must be a whole number.");
  } else if (config.numSimulations < 50) {
    errors.push("Use at least 50 Monte Carlo draws.");
  } else if (config.numSimulations > 5000) {
    errors.push("Use no more than 5,000 Monte Carlo draws in the browser.");
  }
  if (!Number.isSafeInteger(config.seed)) errors.push("seed must be a whole number.");

  if (!rangeIsOrdered(config.growth)) {
    errors.push("Growth assumptions must be finite and ordered from minimum to maximum.");
  }
  validateRangeRecord(config.generalInputs, Object.keys(INPUT_RANGES), "generalInputs", errors);
  validateRangeRecord(config.regionalDistribution, REGIONS, "regionalDistribution", errors);
  if (isRecord(config.generalInputs)) {
    validateRangeBounds(
      config.generalInputs["Hours/day"],
      0,
      24,
      "Hours/day",
      errors,
    );
    validateRangeBounds(
      config.generalInputs["Days/week"],
      0,
      7,
      "Days/week",
      errors,
    );
    for (const key of [
      "Network Participation",
      "% ocupacy",
      "Platform fee",
    ] as const) {
      validateRangeBounds(config.generalInputs[key], 0, 1, key, errors);
    }
    const milesPerHour = config.generalInputs["Miles/hour"];
    if (rangeIsOrdered(milesPerHour) && milesPerHour.min <= 0) {
      errors.push("Miles/hour assumptions must have a strictly positive minimum because the model divides by speed.");
    }
  }
  if (isRecord(config.regionalDistribution)) {
    for (const region of REGIONS) {
      const range = config.regionalDistribution[region];
      if (rangeIsOrdered(range) && range.min <= 0) {
        errors.push(`${region} production-share assumptions must have a strictly positive minimum because prior shares are divisors.`);
      }
    }
  }

  if (!isRecord(config.growthByYear)) {
    errors.push("growthByYear must be an object keyed by year.");
  } else {
    for (const [year, range] of Object.entries(config.growthByYear)) {
      if (!/^\d{4}$/.test(year) || Number(year) < 2022 || Number(year) > 2050) {
        errors.push(`growthByYear.${year} must use a year from 2022 to 2050.`);
      }
      if (!rangeIsOrdered(range)) {
        errors.push(`Growth assumptions for ${year} must be finite and ordered.`);
      }
    }
  }

  if (!isRecord(config.regionalShares)) {
    errors.push("regionalShares must be an object keyed by region.");
  } else {
    let total = 0;
    let complete = true;
    for (const region of REGIONS) {
      const value = config.regionalShares[region];
      if (typeof value !== "number" || !Number.isFinite(value)) {
        errors.push(`regionalShares.${region} must be a finite number.`);
        complete = false;
      } else {
        if (value < 0 || value > 1) errors.push(`regionalShares.${region} must be between 0 and 1.`);
        total += value;
      }
    }
    if (complete && Math.abs(total - 1) > 0.01) {
      errors.push("Regional shares must sum to 100%.");
    }
  }

  if (!isRecord(config.deploymentDates)) {
    errors.push("deploymentDates must be an object keyed by region.");
  } else {
    for (const region of REGIONS) {
      if (!dateIsOrdered(config.deploymentDates[region])) {
        errors.push(`${region} deployment dates must be valid and ordered.`);
      }
    }
  }

  validateImpact(config.impact, errors);
  if (isRecord(config.impact)) {
    validatePositiveDivisor(config.impact.usaMpg, "impact.usaMpg", errors);
    validatePositiveDivisor(config.impact.avgMilesCar, "impact.avgMilesCar", errors);
    validatePositiveDivisor(config.impact.hoursInYear, "impact.hoursInYear", errors);
    if (isRecord(config.impact.co2Produced)) {
      for (const region of ["USA", "Europe", "China"] as const) {
        validatePositiveDivisor(
          config.impact.co2Produced[region],
          `impact.co2Produced.${region}`,
          errors,
        );
      }
    }
    if (isRecord(config.impact.co2PerMile)) {
      const usa = config.impact.co2PerMile.USA;
      if (isRecord(usa)) {
        validatePositiveDivisor(usa.ice, "impact.co2PerMile.USA.ice", errors);
      }
    }
  }
  if (!isRecord(config.vmt)) {
    errors.push("vmt must be an object.");
  } else {
    if (typeof config.vmt.enabled !== "boolean") errors.push("vmt.enabled must be a boolean.");
    if (
      !Array.isArray(config.vmt.arimaOrder) ||
      config.vmt.arimaOrder.length !== 3 ||
      !config.vmt.arimaOrder.every((value) => Number.isSafeInteger(value))
    ) {
      errors.push("vmt.arimaOrder must contain three integers.");
    } else if (config.vmt.arimaOrder.join(",") !== "1,1,1") {
      errors.push("The notebook VMT forecast supports ARIMA order [1, 1, 1].");
    }
  }
  return errors;
}
