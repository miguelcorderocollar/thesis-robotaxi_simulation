/** Allowed tick step mantissas: 1, 2, 2.5, 5 (times 10^n). */
const STEPS = [1, 2, 2.5, 5];

export type NiceScale = {
  /** Round tick values from `min` to `max`, inclusive. */
  ticks: number[];
  /** Domain bottom: the nice tick at or below the data minimum. */
  min: number;
  /** Domain top: the nice tick at or above the data maximum. */
  max: number;
  step: number;
};

/** Remove floating-point noise such as 0.30000000000000004. */
const clean = (value: number) => Number(value.toPrecision(12));

/**
 * Round axis ticks (1/2/2.5/5 × 10^n steps) covering [min, max].
 * `count` is the target number of ticks; the result can have one or two more
 * or fewer, since steps must stay round. The returned domain always contains
 * the data, so the top tick is the nice tick at or above the maximum.
 */
export function niceTicks(min: number, max: number, count = 5): NiceScale {
  let low = Math.min(min, max);
  let high = Math.max(min, max);
  if (high === low) {
    const pad = Math.abs(high) || 1;
    low -= pad / 2;
    high += pad / 2;
    if (min === 0 && max === 0) low = 0;
  }
  const raw = (high - low) / Math.max(count - 1, 1);
  const base = Math.floor(Math.log10(raw));
  const candidates = [-1, 0, 1].flatMap((offset) =>
    STEPS.map((mantissa) => {
      const step = mantissa * 10 ** (base + offset);
      const niceMin = clean(Math.floor(low / step + 1e-9) * step);
      const niceMax = clean(Math.ceil(high / step - 1e-9) * step);
      const length = Math.round((niceMax - niceMin) / step) + 1;
      // Share of the domain that is empty headroom above the data.
      const waste = (niceMax - niceMin - (high - low)) / (niceMax - niceMin);
      return { step, niceMin, niceMax, length, waste };
    }),
  );
  const fitting = candidates.filter(
    ({ length }) => length >= Math.max(3, count - 1) && length <= count + 1,
  );
  const pool = fitting.length ? fitting : candidates;
  const best = pool.reduce((winner, candidate) => {
    const score = (c: (typeof candidates)[number]) =>
      fitting.length
        ? c.waste + Math.abs(c.length - count) * 0.01
        : Math.abs(c.length - count);
    return score(candidate) < score(winner) ? candidate : winner;
  });
  const { step, niceMin, niceMax, length } = best;
  return {
    ticks: Array.from({ length }, (_, index) => clean(niceMin + index * step)),
    min: niceMin,
    max: niceMax,
    step: clean(step),
  };
}
