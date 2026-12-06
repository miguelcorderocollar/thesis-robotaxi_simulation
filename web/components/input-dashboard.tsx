"use client";

import { useEffect, useRef, useState } from "react";

import {
  formatAxisTick,
  formatDays,
  formatFarePerMile,
  formatHours,
  formatMph,
  formatPercent,
  formatYears,
} from "../lib/format";
import { niceTicks } from "../lib/ticks";
import {
  REGIONS,
  type DistributionRange,
  type GeneralInputKey,
  type SimulationConfig,
} from "../lib/types";

const operating: {
  key: GeneralInputKey;
  label: string;
  format: (value: number) => string;
}[] = [
  { key: "Network Participation", label: "Participation", format: formatPercent },
  { key: "Hours/day", label: "Hours per day", format: formatHours },
  { key: "% ocupacy", label: "Occupancy", format: formatPercent },
  { key: "Days/week", label: "Days per week", format: formatDays },
  { key: "Price/Mile", label: "Non-Asia fare", format: formatFarePerMile },
  { key: "Price/Mile Asia", label: "Asia fare", format: formatFarePerMile },
  { key: "Costs/Mile", label: "Operating cost", format: formatFarePerMile },
  { key: "Platform fee", label: "Platform fee", format: formatPercent },
  { key: "Miles/hour", label: "Average speed", format: formatMph },
  { key: "Car Lifespan", label: "Vehicle lifespan", format: formatYears },
];
const dateValue = (value: string) => {
  if (!value.includes("/")) return Date.parse(value);
  const [day, month, year] = value.split("/").map(Number);
  return Date.UTC(year, month - 1, day);
};
const dateLabel = (value: number) =>
  new Date(value).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

function RangeStrip({
  label,
  range,
  format,
  domain,
}: {
  label: string;
  range: DistributionRange;
  format: (value: number) => string;
  domain?: readonly [number, number];
}) {
  const center = (range.bear + range.bull) / 2;
  let sigma = Math.abs(range.bull - center);
  if (sigma < 1e-10) sigma = Math.abs(range.max - range.min) / 4;
  const pointMass = sigma < 1e-10 || range.max <= range.min;
  const [axisMin, axisMax] = domain ?? [range.min, range.max];
  const x = (value: number) =>
    4 +
    (axisMax === axisMin ? 0.5 : (value - axisMin) / (axisMax - axisMin)) * 292;
  const samples = pointMass
    ? []
    : Array.from({ length: 61 }, (_, index) => {
        const value = range.min + ((range.max - range.min) * index) / 60;
        const density = Math.exp(-0.5 * ((value - center) / sigma) ** 2);
        return { value, density };
      });
  const peak = Math.max(...samples.map((sample) => sample.density), 1e-12);
  const curve = samples
    .map(
      ({ value, density }) =>
        `L${x(value).toFixed(2)},${(58 - (density / peak) * 44).toFixed(2)}`,
    )
    .join(" ");
  const values = [
    { name: "Minimum", value: range.min },
    { name: "Lower", value: range.bear },
    { name: "Upper", value: range.bull },
    { name: "Maximum", value: range.max },
  ];
  return (
    <div className="input-range input-density">
      <div className="input-range-heading">
        <span>{label}</span>
        <strong>Peak {format(center)}</strong>
      </div>
      <svg
        viewBox="0 0 300 66"
        preserveAspectRatio="none"
        role="img"
        aria-label={`${label} truncated normal distribution. Peak ${format(center)}. ${values.map(({ name, value }) => `${name} ${format(value)}`).join(", ")}.${domain ? ` Shared axis from ${format(axisMin)} to ${format(axisMax)}.` : ""}`}
      >
        <line x1="4" x2="296" y1="58" y2="58" stroke="var(--line)" />
        {pointMass ? (
          <line
            x1={x(center)}
            x2={x(center)}
            y1="10"
            y2="58"
            stroke="var(--red-soft)"
            strokeWidth="3"
          />
        ) : (
          <>
            <path
              d={`M${x(range.min).toFixed(2)},58 ${curve} L${x(range.max).toFixed(2)},58 Z`}
              fill="var(--red-soft)"
              fillOpacity="0.14"
            />
            <path
              d={curve.replace(/^L/, "M")}
              fill="none"
              stroke="var(--red-soft)"
              strokeWidth="2"
            />
            {[range.bear, range.bull].map((value, index) => (
              <line
                key={index}
                x1={x(value)}
                x2={x(value)}
                y1="14"
                y2="58"
                stroke="var(--red-soft)"
                strokeOpacity="0.45"
                strokeDasharray="2 3"
              />
            ))}
          </>
        )}
        {[range.min, range.max].map((value, index) => (
          <line
            key={index}
            x1={x(value)}
            x2={x(value)}
            y1="54"
            y2="62"
            stroke="var(--muted)"
          />
        ))}
      </svg>
      {!domain && (
        <div className="input-density-values">
          {values.map(({ name, value }) => (
            <span key={name}>
              <small>{name}</small>
              {format(value)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function InputDashboard({
  config,
  stale,
  hasResult,
  onAdvanced,
}: {
  config: SimulationConfig;
  stale: boolean;
  hasResult: boolean;
  onAdvanced: () => void;
}) {
  const growthChart = useRef<SVGSVGElement>(null);
  const [chartWidth, setChartWidth] = useState(740);
  useEffect(() => {
    const chart = growthChart.current;
    if (!chart) return;
    const observer = new ResizeObserver(([entry]) => {
      setChartWidth(Math.max(200, entry.contentRect.width));
    });
    observer.observe(chart);
    return () => observer.disconnect();
  }, []);
  const years = Array.from(
    { length: config.yearsToSimulate - 2022 + 1 },
    (_, i) => 2022 + i,
  );
  const growth = years.map(
    (year) => config.growthByYear[String(year)] ?? config.growth,
  );
  const growthScale = niceTicks(
    Math.min(0, ...growth.map((r) => r.min)),
    Math.max(0.01, ...growth.map((r) => r.max)),
    chartWidth < 500 ? 3 : 4,
  );
  const low = growthScale.min;
  const high = growthScale.max;
  const growthDigits = growthScale.step * 100 >= 1 ? 0 : 1;
  const gx = (i: number) =>
    48 +
    (years.length === 1 ? 0.5 : i / (years.length - 1)) * (chartWidth - 80);
  const gy = (v: number) => 174 - ((v - low) / (high - low)) * 150;
  const regionalAxis: [number, number] = [
    0,
    Math.ceil(
      Math.max(
        ...REGIONS.map((region) => config.regionalDistribution[region].max),
      ) * 20,
    ) / 20,
  ];
  const dateAxis: [number, number] = [
    Math.min(
      ...REGIONS.map((region) => dateValue(config.deploymentDates[region].min)),
    ),
    Math.max(
      ...REGIONS.map((region) => dateValue(config.deploymentDates[region].max)),
    ),
  ];
  return (
    <div className="input-dashboard">
      <header className="input-overview-header">
        <div>
          <h2>Model inputs</h2>
          <p>
            {stale
              ? "Current inputs · Results use previous inputs"
              : hasResult
                ? "Current inputs · Match completed run"
                : "Current inputs · Not run yet"}
          </p>
        </div>
        <button type="button" className="text-button" onClick={onAdvanced}>
          Edit ranges
        </button>
      </header>
      <div className="input-run-summary">
        <span>2022–{config.yearsToSimulate}</span>
        <span>{config.numSimulations.toLocaleString()} draws</span>
        <span>Seed {config.seed}</span>
      </div>
      <section className="input-panel">
        <div className="input-panel-heading">
          <h3>Operating assumptions</h3>
          <span>Truncated normal</span>
        </div>
        <p className="input-distribution-intro">
          Each draw follows a truncated normal curve. Lower and upper mark one
          standard deviation around its peak, not percentiles. Minimum and
          maximum cut it off. Sliders on the left move lower. Curve height shows
          relative likelihood; each row has its own scale.
        </p>
        <div className="input-operating-grid">
          {operating.map(({ key, label, format }) => (
            <RangeStrip
              key={key}
              label={label}
              range={config.generalInputs[key]}
              format={format}
            />
          ))}
        </div>
      </section>
      <section className="input-panel">
        <div className="input-panel-heading">
          <h3>Annual production growth</h3>
          <span>% per year</span>
        </div>
        <svg
          className="input-growth-chart"
          ref={growthChart}
          viewBox={`0 0 ${chartWidth} 212`}
          role="img"
          aria-label={`Annual production growth assumptions, 2022 to ${config.yearsToSimulate}. Each column shows minimum, lower, upper and maximum. Exact values are available in Advanced assumptions.`}
        >
          {growthScale.ticks.map((v) => (
            <g key={v}>
              <line
                x1="48"
                x2={chartWidth - 32}
                y1={gy(v)}
                y2={gy(v)}
                stroke="var(--line)"
              />
              <text x="38" y={gy(v) + 4} textAnchor="end">
                {formatPercent(v, growthDigits)}
              </text>
            </g>
          ))}
          {growth.map((r, i) => (
            <g key={years[i]}>
              <title>{`${years[i]}: minimum ${formatPercent(r.min)}, lower ${formatPercent(r.bear)}, upper ${formatPercent(r.bull)}, maximum ${formatPercent(r.max)}`}</title>
              <line
                x1={gx(i)}
                x2={gx(i)}
                y1={gy(r.min)}
                y2={gy(r.max)}
                stroke="var(--muted)"
                strokeWidth="2"
              />
              <line
                x1={gx(i)}
                x2={gx(i)}
                y1={gy(r.bear)}
                y2={gy(r.bull)}
                stroke="var(--red-soft)"
                strokeWidth={Math.min(12, 440 / years.length)}
                strokeLinecap="round"
              />
            </g>
          ))}
          {[
            ...new Set([
              0,
              Math.floor((years.length - 1) / 2),
              years.length - 1,
            ]),
          ].map((i) => (
            <text key={i} x={gx(i)} y="202" textAnchor="middle">
              {years[i]}
            </text>
          ))}
        </svg>
      </section>
      <div className="input-context-grid">
        <section className="input-panel">
          <div className="input-panel-heading">
            <h3>Regional production</h3>
            <span>
              {formatPercent(regionalAxis[0], 0)}–{formatPercent(regionalAxis[1], 0)} ·
              shared axis
            </span>
          </div>
          {REGIONS.map((region) => (
            <RangeStrip
              key={region}
              label={region}
              range={config.regionalDistribution[region]}
              format={formatPercent}
              domain={regionalAxis}
            />
          ))}
          <div
            className="input-shared-axis"
            aria-label={`Shared regional axis, ${formatPercent(regionalAxis[0])} to ${formatPercent(regionalAxis[1])}`}
          >
            <span>{formatAxisTick(formatPercent(regionalAxis[0]))}</span>
            <span>{formatAxisTick(formatPercent(regionalAxis[1]))}</span>
          </div>
          <p className="control-note">
            The model draws regional weights from these curves, then normalizes
            them to 100% in each draw.
          </p>
        </section>
        <section className="input-panel">
          <div className="input-panel-heading">
            <h3>Deployment windows</h3>
            <span>
              {dateLabel(dateAxis[0])}–{dateLabel(dateAxis[1])} · shared axis
            </span>
          </div>
          {REGIONS.map((region) => {
            const d = config.deploymentDates[region];
            return (
              <RangeStrip
                key={region}
                label={region}
                range={{
                  min: dateValue(d.min),
                  bear: dateValue(d.bear),
                  bull: dateValue(d.bull),
                  max: dateValue(d.max),
                }}
                format={dateLabel}
                domain={dateAxis}
              />
            );
          })}
          <div
            className="input-shared-axis"
            aria-label={`Shared deployment axis, ${dateLabel(dateAxis[0])} to ${dateLabel(dateAxis[1])}`}
          >
            <span>{dateLabel(dateAxis[0])}</span>
            <span>{dateLabel(dateAxis[1])}</span>
          </div>
        </section>
      </div>
    </div>
  );
}
