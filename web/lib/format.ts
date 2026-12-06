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

/** A fraction (0.25) as a percentage, no space, one decimal by default ("25.0%"). */
export function formatPercent(value: number, digits = 1): string {
  return `${(value * 100).toFixed(digits)}%`;
}

/** A fraction as a percentage with two decimals, for small shares. */
export function formatPercentPrecise(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

/** Hours, one decimal: "10.5 h". */
export function formatHours(value: number): string {
  return `${value.toFixed(1)} h`;
}

/** Days, one decimal: "6.1 days". */
export function formatDays(value: number): string {
  return `${value.toFixed(1)} days`;
}

/** Years, one decimal: "10.3 years". */
export function formatYears(value: number): string {
  return `${value.toFixed(1)} years`;
}

/** Speed, one decimal: "35.0 mph". */
export function formatMph(value: number): string {
  return `${value.toFixed(1)} mph`;
}

/** Currency per mile, two decimals, no spaces: "$0.80/mi". */
export function formatFarePerMile(value: number): string {
  return `$${value.toFixed(2)}/mi`;
}

/**
 * Tidy an axis tick label: "1.0T" becomes "1T" and "$0.0" becomes "$0",
 * while "2.5T" and "25.5%" are kept.
 */
export function formatAxisTick(label: string): string {
  return label.replace(/\.0+(?=\D*$)/, "");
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
