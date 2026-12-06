import { formatAxisTick, formatDollars } from "../../lib/format";
import { quantile } from "../../lib/stats";
import { niceTicks } from "../../lib/ticks";

export function MiniHistogram({
  label,
  values,
  color,
  domain,
  formatter = formatDollars,
}: {
  label: string;
  values: number[];
  color: string;
  domain: [number, number];
  formatter?: (value: number) => string;
}) {
  const { min, max } = niceTicks(domain[0], domain[1], 3);
  const span = max - min;
  const bins = Array.from({ length: 12 }, () => 0);
  values.forEach((value) => {
    bins[
      Math.min(
        bins.length - 1,
        Math.floor(((value - min) / span) * bins.length),
      )
    ] += 1;
  });
  const peak = Math.max(...bins, 1);
  return (
    <div className="mini-histogram">
      <div className="histogram-heading">
        <span>{label}</span>
        <small>{formatter(quantile(values, 0.5))} median</small>
      </div>
      <div className="histogram-bars" aria-label={`${label} distribution`}>
        {bins.map((bin, index) => (
          <i
            key={index}
            style={{ height: `${(bin / peak) * 100}%`, backgroundColor: color }}
          />
        ))}
      </div>
      <div className="histogram-axis">
        <span>{formatAxisTick(formatter(min))}</span>
        <span>{formatAxisTick(formatter(max))}</span>
      </div>
    </div>
  );
}
