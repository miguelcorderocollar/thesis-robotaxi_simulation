/**
 * Global, rank-based sensitivity analysis of the Monte Carlo engine.
 *
 * One Monte Carlo run samples every assumption independently. For each
 * headline output and reporting year, every assumption is scored by its
 * Spearman rank correlation with the output across draws, and by the
 * difference in the average output between the draws where that assumption
 * fell in its lowest and highest fifth. See docs/sensitivity-method.md.
 */
import { REGIONS } from "./data";
import { runSimulationDraws, type SimulationDraws } from "./simulation";
import type { Region, SimulationConfig } from "./types";

export const SENSITIVITY_METHOD = "spearman-rank-correlation" as const;

export type SensitivityOutputKey = "robotaxiMiles" | "revenue" | "fleet" | "co2Saved" | "usPercentageVmt";

export const SENSITIVITY_OUTPUTS: Record<SensitivityOutputKey, { label: string; unit: string }> = {
  robotaxiMiles: { label: "Robotaxi miles", unit: "miles per year" },
  revenue: { label: "Platform revenue", unit: "USD per year" },
  fleet: { label: "Fleet in service", unit: "vehicles" },
  co2Saved: { label: "CO₂ saved", unit: "tonnes per year" },
  usPercentageVmt: { label: "US VMT share", unit: "share of US vehicle miles" },
};

export type FactorGroup = "operating" | "production growth" | "regional mix" | "deployment";

export interface SensitivityFactor {
  id: string;
  label: string;
  group: FactorGroup;
  /** How the per-draw value of this factor is formed for a reporting year. */
  summary: string;
}

export interface FactorSensitivity {
  factorId: string;
  /** Spearman rank correlation between the factor and the output, −1…1. */
  rho: number;
  /**
   * Approximate standard error of rho: Bonett & Wright's (2000) variance of
   * atanh(rho), (1 + rho²/2) / (n − 3), mapped back with the delta method.
   */
  rhoStandardError: number;
  /** Mean output over draws where the factor was in its lowest fifth. */
  lowMean: number;
  /** Mean output over draws where the factor was in its highest fifth. */
  highMean: number;
}

export interface OutputSensitivity {
  output: SensitivityOutputKey;
  year: number;
  /** Mean output over all draws. */
  mean: number;
  /**
   * R² of a linear regression of the output's ranks on all factors' ranks:
   * the share of rank variation that monotone, additive effects explain.
   */
  rankRegressionR2: number;
  /** Sorted by |rho|, largest first. */
  factors: FactorSensitivity[];
}

export interface SensitivityOptions {
  seed: number;
  draws: number;
  reportingYears: number[];
  /** Engine batch size; batches use consecutive seeds. Defaults to 5,000. */
  batchSize?: number;
  /** Fraction of draws in each tail for the low/high means. Defaults to 0.2. */
  tailFraction?: number;
}

export interface SensitivityResult {
  method: typeof SENSITIVITY_METHOD;
  seed: number;
  draws: number;
  batchSize: number;
  tailFraction: number;
  reportingYears: number[];
  factors: SensitivityFactor[];
  outputs: OutputSensitivity[];
}

const OPERATING_FACTORS: Array<{ key: keyof SimulationDraws["inputs"]["operating"]; label: string }> = [
  { key: "Network Participation", label: "Network participation" },
  { key: "Hours/day", label: "Hours per day" },
  { key: "Days/week", label: "Days per week" },
  { key: "Miles/hour", label: "Miles per hour" },
  { key: "% ocupacy", label: "Paid occupancy" },
  { key: "Price/Mile", label: "Price per mile" },
  { key: "Price/Mile Asia", label: "Price per mile (Asia)" },
  { key: "Platform fee", label: "Platform fee" },
  { key: "Costs/Mile", label: "Costs per mile" },
  { key: "Car Lifespan", label: "Car lifespan" },
];

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function sensitivityFactors(): SensitivityFactor[] {
  return [
    ...OPERATING_FACTORS.map(({ key, label }) => ({
      id: slug(key),
      label,
      group: "operating" as const,
      summary: "The draw's sampled value.",
    })),
    {
      id: "production-growth",
      label: "Production growth",
      group: "production growth",
      summary: "Cumulative production from 2022 to the reporting year, relative to 2021 production: the sum over years of the product of (1 + growth) up to each year.",
    },
    ...REGIONS.map((region) => ({
      id: `share-${slug(region)}`,
      label: `Production share: ${region}`,
      group: "regional mix" as const,
      summary: "Mean of the raw (pre-normalization) share draws over 2022 to the reporting year.",
    })),
    ...REGIONS.map((region) => ({
      id: `launch-${slug(region)}`,
      label: `Launch date: ${region}`,
      group: "deployment" as const,
      summary: "The draw's sampled deployment date.",
    })),
  ];
}

/** Per-draw factor values for one reporting year index, in `sensitivityFactors()` order. */
function factorValues(draws: SimulationDraws, yearIndex: number): Float64Array[] {
  const { inputs } = draws;
  const count = inputs.growthByYear.length;
  const columns: Float64Array[] = OPERATING_FACTORS.map(({ key }) => inputs.operating[key]);
  const growth = new Float64Array(count);
  for (let draw = 0; draw < count; draw += 1) {
    let product = 1;
    let cumulative = 0;
    for (let year = 0; year <= yearIndex; year += 1) {
      product *= 1 + inputs.growthByYear[draw][year];
      cumulative += product;
    }
    growth[draw] = cumulative;
  }
  columns.push(growth);
  for (const region of REGIONS) {
    const shares = new Float64Array(count);
    const matrix = inputs.rawRegionalDistribution[region];
    for (let draw = 0; draw < count; draw += 1) {
      let sum = 0;
      for (let year = 0; year <= yearIndex; year += 1) sum += matrix[draw][year];
      shares[draw] = sum / (yearIndex + 1);
    }
    columns.push(shares);
  }
  for (const region of REGIONS) columns.push(inputs.deploymentDates[region as Region]);
  return columns;
}

/** Average ranks (1-based), ties share their mean rank. */
export function rank(values: ArrayLike<number>): Float64Array {
  const order = Array.from({ length: values.length }, (_, index) => index);
  order.sort((left, right) => values[left] - values[right] || left - right);
  const ranks = new Float64Array(values.length);
  let start = 0;
  while (start < order.length) {
    let end = start;
    while (end + 1 < order.length && values[order[end + 1]] === values[order[start]]) end += 1;
    const averageRank = (start + end) / 2 + 1;
    for (let position = start; position <= end; position += 1) ranks[order[position]] = averageRank;
    start = end + 1;
  }
  return ranks;
}

function pearson(left: ArrayLike<number>, right: ArrayLike<number>): number {
  const count = left.length;
  let meanLeft = 0;
  let meanRight = 0;
  for (let index = 0; index < count; index += 1) {
    meanLeft += left[index];
    meanRight += right[index];
  }
  meanLeft /= count;
  meanRight /= count;
  let covariance = 0;
  let varianceLeft = 0;
  let varianceRight = 0;
  for (let index = 0; index < count; index += 1) {
    const deltaLeft = left[index] - meanLeft;
    const deltaRight = right[index] - meanRight;
    covariance += deltaLeft * deltaRight;
    varianceLeft += deltaLeft * deltaLeft;
    varianceRight += deltaRight * deltaRight;
  }
  if (varianceLeft <= 0 || varianceRight <= 0) return 0;
  return covariance / Math.sqrt(varianceLeft * varianceRight);
}

export function spearmanStandardError(rho: number, count: number): number {
  return (1 - rho * rho) * Math.sqrt((1 + (rho * rho) / 2) / (count - 3));
}

export function spearman(left: ArrayLike<number>, right: ArrayLike<number>): number {
  return pearson(rank(left), rank(right));
}

/** R² of an OLS fit of `target` on `predictors` (with intercept), via normal equations. */
function regressionR2(target: Float64Array, predictors: Float64Array[]): number {
  const count = target.length;
  const columns = predictors.filter((column) => {
    const first = column[0];
    for (let index = 1; index < count; index += 1) if (column[index] !== first) return true;
    return false;
  });
  const size = columns.length + 1;
  const design = (row: number, column: number) => (column === 0 ? 1 : columns[column - 1][row]);
  const normal = Array.from({ length: size }, () => new Float64Array(size + 1));
  for (let row = 0; row < count; row += 1) {
    for (let i = 0; i < size; i += 1) {
      const xi = design(row, i);
      for (let j = i; j < size; j += 1) normal[i][j] += xi * design(row, j);
      normal[i][size] += xi * target[row];
    }
  }
  for (let i = 0; i < size; i += 1) for (let j = 0; j < i; j += 1) normal[i][j] = normal[j][i];
  // Gaussian elimination with partial pivoting.
  for (let pivot = 0; pivot < size; pivot += 1) {
    let best = pivot;
    for (let row = pivot + 1; row < size; row += 1) if (Math.abs(normal[row][pivot]) > Math.abs(normal[best][pivot])) best = row;
    [normal[pivot], normal[best]] = [normal[best], normal[pivot]];
    const divisor = normal[pivot][pivot];
    if (Math.abs(divisor) < 1e-12) continue;
    for (let column = pivot; column <= size; column += 1) normal[pivot][column] /= divisor;
    for (let row = 0; row < size; row += 1) {
      if (row === pivot) continue;
      const factor = normal[row][pivot];
      if (factor === 0) continue;
      for (let column = pivot; column <= size; column += 1) normal[row][column] -= factor * normal[pivot][column];
    }
  }
  const coefficients = normal.map((row) => row[size]);
  let mean = 0;
  for (let row = 0; row < count; row += 1) mean += target[row];
  mean /= count;
  let residual = 0;
  let total = 0;
  for (let row = 0; row < count; row += 1) {
    let fitted = 0;
    for (let column = 0; column < size; column += 1) fitted += coefficients[column] * design(row, column);
    residual += (target[row] - fitted) ** 2;
    total += (target[row] - mean) ** 2;
  }
  return total <= 0 ? 0 : Math.max(0, 1 - residual / total);
}

function tailMeans(factorRanks: Float64Array, output: Float64Array, tailFraction: number): { low: number; high: number } {
  const count = output.length;
  const order = Array.from({ length: count }, (_, index) => index).sort(
    (left, right) => factorRanks[left] - factorRanks[right] || left - right,
  );
  const tail = Math.max(1, Math.floor(count * tailFraction));
  if (factorRanks[order[0]] === factorRanks[order[count - 1]]) {
    const mean = output.reduce((sum, value) => sum + value, 0) / count;
    return { low: mean, high: mean };
  }
  let low = 0;
  let high = 0;
  for (let position = 0; position < tail; position += 1) {
    low += output[order[position]];
    high += output[order[count - 1 - position]];
  }
  return { low: low / tail, high: high / tail };
}

function concatDraws(batches: SimulationDraws[]): SimulationDraws {
  if (batches.length === 1) return batches[0];
  const concatVectors = (vectors: Float64Array[]) => {
    const result = new Float64Array(vectors.reduce((sum, vector) => sum + vector.length, 0));
    let offset = 0;
    for (const vector of vectors) {
      result.set(vector, offset);
      offset += vector.length;
    }
    return result;
  };
  const first = batches[0];
  const operating = Object.fromEntries(
    Object.keys(first.inputs.operating).map((key) => [
      key,
      concatVectors(batches.map((batch) => batch.inputs.operating[key as keyof typeof first.inputs.operating])),
    ]),
  ) as SimulationDraws["inputs"]["operating"];
  const rows = <T,>(pick: (batch: SimulationDraws) => T[]) => batches.flatMap(pick);
  return {
    years: first.years,
    inputs: {
      operating,
      growthByYear: rows((batch) => batch.inputs.growthByYear),
      rawRegionalDistribution: Object.fromEntries(
        REGIONS.map((region) => [region, rows((batch) => batch.inputs.rawRegionalDistribution[region])]),
      ) as Record<Region, Float64Array[]>,
      deploymentDates: Object.fromEntries(
        REGIONS.map((region) => [region, concatVectors(batches.map((batch) => batch.inputs.deploymentDates[region]))]),
      ) as Record<Region, Float64Array>,
    },
    outputs: {
      robotaxiMiles: rows((batch) => batch.outputs.robotaxiMiles),
      revenue: rows((batch) => batch.outputs.revenue),
      fleet: rows((batch) => batch.outputs.fleet),
      co2Saved: rows((batch) => batch.outputs.co2Saved),
      usPercentageVmt: first.outputs.usPercentageVmt ? rows((batch) => batch.outputs.usPercentageVmt ?? []) : null,
    },
  };
}

/**
 * Runs the engine on `config` (ignoring its own seed and draw count) and
 * scores every assumption against every headline output and reporting year.
 * Deterministic for a given config, seed, draw count and batch size.
 */
export function runSensitivity(config: SimulationConfig, options: SensitivityOptions): SensitivityResult {
  const batchSize = options.batchSize ?? 5000;
  const tailFraction = options.tailFraction ?? 0.2;
  const batches: SimulationDraws[] = [];
  for (let done = 0, batch = 0; done < options.draws; batch += 1) {
    const size = Math.min(batchSize, options.draws - done);
    batches.push(runSimulationDraws({ ...config, seed: options.seed + batch, numSimulations: size }));
    done += size;
  }
  const draws = concatDraws(batches);
  const factors = sensitivityFactors();
  const outputs: OutputSensitivity[] = [];

  for (const year of options.reportingYears) {
    const yearIndex = draws.years.indexOf(year);
    if (yearIndex < 0) throw new RangeError(`Reporting year ${year} is outside the simulated years.`);
    const factorRanks = factorValues(draws, yearIndex).map(rank);
    for (const output of Object.keys(SENSITIVITY_OUTPUTS) as SensitivityOutputKey[]) {
      const matrix = draws.outputs[output];
      if (!matrix) continue;
      const values = Float64Array.from(matrix, (row) => row[yearIndex]);
      const outputRanks = rank(values);
      const count = values.length;
      const scored = factors.map((factor, index): FactorSensitivity => {
        const rho = pearson(factorRanks[index], outputRanks);
        const { low, high } = tailMeans(factorRanks[index], values, tailFraction);
        return {
          factorId: factor.id,
          rho,
          rhoStandardError: spearmanStandardError(rho, count),
          lowMean: low,
          highMean: high,
        };
      });
      scored.sort((left, right) => Math.abs(right.rho) - Math.abs(left.rho));
      outputs.push({
        output,
        year,
        mean: values.reduce((sum, value) => sum + value, 0) / count,
        rankRegressionR2: regressionR2(outputRanks, factorRanks),
        factors: scored,
      });
    }
  }

  return {
    method: SENSITIVITY_METHOD,
    seed: options.seed,
    draws: options.draws,
    batchSize,
    tailFraction,
    reportingYears: options.reportingYears,
    factors,
    outputs,
  };
}

export interface SensitivityStability {
  seeds: number[];
  /** Largest |Δrho| for any output, year and factor between any two seeds. */
  maxAbsRhoDifference: number;
  /** Largest |Δrho| divided by its combined standard error. */
  maxStandardizedDifference: number;
  /**
   * Order swaps between two drivers (|rho| ≥ `threshold`) whose gap in the
   * first run of a pair was larger than `tieMargin` combined standard errors, as
   * "output@year: a > b". Swaps inside that margin are statistical ties and
   * are listed in `ties` instead.
   */
  rankingDisagreements: string[];
  ties: string[];
  threshold: number;
  tieMargin: number;
}

/** Compares every pair of runs that differ only in seed. */
export function compareSensitivity(runs: SensitivityResult[], threshold = 0.1, tieMargin = 3): SensitivityStability {
  let maxAbsRhoDifference = 0;
  let maxStandardizedDifference = 0;
  const rankingDisagreements = new Set<string>();
  const ties = new Set<string>();
  const pairs: Array<[SensitivityResult, SensitivityResult]> = [];
  for (let first = 0; first < runs.length; first += 1) {
    for (let second = first + 1; second < runs.length; second += 1) pairs.push([runs[first], runs[second]]);
  }
  for (const [reference, other] of pairs) {
    for (const [index, output] of reference.outputs.entries()) {
      const label = `${output.output}@${output.year}`;
      const drivers = output.factors.filter((factor) => Math.abs(factor.rho) >= threshold);
      const otherOutput = other.outputs[index];
      if (otherOutput.output !== output.output || otherOutput.year !== output.year) {
        throw new Error("Sensitivity runs must cover the same outputs and years.");
      }
      const lookup = new Map(otherOutput.factors.map((factor) => [factor.factorId, factor]));
      for (const factor of output.factors) {
        const match = lookup.get(factor.factorId);
        if (!match) throw new Error(`Missing factor ${factor.factorId}.`);
        const difference = Math.abs(factor.rho - match.rho);
        maxAbsRhoDifference = Math.max(maxAbsRhoDifference, difference);
        // A factor that fully determines the output (|rho| = 1) has zero standard error in both runs.
        const combinedError = Math.hypot(factor.rhoStandardError, match.rhoStandardError);
        if (combinedError > 0) {
          maxStandardizedDifference = Math.max(maxStandardizedDifference, difference / combinedError);
        }
      }
      for (let higher = 0; higher < drivers.length; higher += 1) {
        for (let lower = higher + 1; lower < drivers.length; lower += 1) {
          const a = drivers[higher];
          const b = drivers[lower];
          if (Math.abs(lookup.get(a.factorId)!.rho) >= Math.abs(lookup.get(b.factorId)!.rho)) continue;
          const gap = Math.abs(a.rho) - Math.abs(b.rho);
          const entry = `${label}: ${a.factorId} > ${b.factorId}`;
          if (gap > tieMargin * Math.hypot(a.rhoStandardError, b.rhoStandardError)) rankingDisagreements.add(entry);
          else ties.add(entry);
        }
      }
    }
  }
  return {
    seeds: runs.map((run) => run.seed),
    maxAbsRhoDifference,
    maxStandardizedDifference,
    rankingDisagreements: [...rankingDisagreements],
    ties: [...ties],
    threshold,
    tieMargin,
  };
}
