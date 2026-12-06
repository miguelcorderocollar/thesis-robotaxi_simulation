/** Compact magnitude formatting: 1.2k, 3.4M, 5.6B, 7.8T. */
export function formatCompact(value: number, digits = 1): string {
  const absolute = Math.abs(value);
  if (absolute >= 1e12) return `${(value / 1e12).toFixed(digits)}T`;
  if (absolute >= 1e9) return `${(value / 1e9).toFixed(digits)}B`;
  if (absolute >= 1e6) return `${(value / 1e6).toFixed(digits)}M`;
  if (absolute >= 1e3) return `${(value / 1e3).toFixed(digits)}k`;
  return value.toFixed(digits);
}

export function formatDollars(value: number): string {
  return `$${formatCompact(value)}`;
}

/** A fraction (0.25) as a percentage with one decimal ("25.0%"). */
export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

/** A fraction as a percentage with two decimals, for small shares. */
export function formatPercentPrecise(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

export function formatHours(value: number): string {
  return `${value.toFixed(1)} h`;
}

export function formatFarePerMile(value: number): string {
  return `$${value.toFixed(2)} / mi`;
}

/** One-decimal plain number, e.g. a displacement coefficient. */
export function formatOneDecimal(value: number): string {
  return value.toFixed(1);
}

/** Full-precision table cell, up to four decimals with thousands separators. */
export function formatTableNumber(value: number): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: 4 });
}

/** A runtime in milliseconds as seconds with two decimals, e.g. "1.23s". */
export function formatSeconds(milliseconds: number): string {
  return `${(milliseconds / 1000).toFixed(2)}s`;
}
