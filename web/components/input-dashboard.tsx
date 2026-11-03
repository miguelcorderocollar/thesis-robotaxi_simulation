"use client";

import { useEffect, useRef, useState } from "react";

import {
  REGIONS,
  type DistributionRange,
  type GeneralInputKey,
  type SimulationConfig,
} from "../lib/types";

const operating: {
  key: GeneralInputKey;
  label: string;
  unit: string;
  scale?: number;
}[] = [
  {
    key: "Network Participation",
    label: "Participation",
    unit: "%",
    scale: 100,
  },
  { key: "Hours/day", label: "Hours per day", unit: "h" },
  { key: "% ocupacy", label: "Occupancy", unit: "%", scale: 100 },
  { key: "Days/week", label: "Days per week", unit: "days" },
  { key: "Price/Mile", label: "Non-Asia fare", unit: "$/mi" },
  { key: "Price/Mile Asia", label: "Asia fare", unit: "$/mi" },
  { key: "Costs/Mile", label: "Operating cost", unit: "$/mi" },
  { key: "Platform fee", label: "Platform fee", unit: "%", scale: 100 },
  { key: "Miles/hour", label: "Average speed", unit: "mph" },
  { key: "Car Lifespan", label: "Vehicle lifespan", unit: "years" },
];
const number = (value: number) =>
  value.toLocaleString("en-US", { maximumFractionDigits: 2 });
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
  domain?: [number, number];
}) {
  const [start, end] = domain ?? [range.min, range.max];
  const x = (value: number) =>
    4 + (end === start ? 0.5 : (value - start) / (end - start)) * 292;
  return (
    <div className="input-range">
      <div className="input-range-heading">
        <span>{label}</span>
        <strong>
          {format(range.bear)} <span>–</span> {format(range.bull)}
        </strong>
      </div>
      <svg
        viewBox="0 0 300 24"
        role="img"
        aria-label={`${label}: minimum ${format(range.min)}, lower ${format(range.bear)}, upper ${format(range.bull)}, maximum ${format(range.max)}`}
      >
        <line
          x1="4"
          x2="296"
          y1="12"
          y2="12"
          stroke="var(--line)"
          strokeWidth="2"
        />
        <line
          x1={x(range.min)}
          x2={x(range.max)}
          y1="12"
          y2="12"
          stroke="var(--muted)"
          strokeWidth="2"
        />
        <line
          x1={x(range.bear)}
          x2={x(range.bull)}
          y1="12"
          y2="12"
          stroke="var(--red-soft)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {[range.min, range.max].map((v, i) => (
          <line
            key={i}
            x1={x(v)}
            x2={x(v)}
            y1="7"
            y2="17"
            stroke="var(--muted)"
          />
        ))}
        {[range.bear, range.bull].map((v, i) => (
          <circle key={i} cx={x(v)} cy="12" r="3" fill="var(--red-soft)" />
        ))}
      </svg>
      <div className="input-range-bounds">
        <span>{format(start)}</span>
        <span>{format(end)}</span>
      </div>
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
  const low = Math.min(0, ...growth.map((r) => r.min));
  const high = Math.max(0.01, ...growth.map((r) => r.max));
  const gx = (i: number) =>
    48 +
    (years.length === 1 ? 0.5 : i / (years.length - 1)) * (chartWidth - 80);
  const gy = (v: number) => 174 - ((v - low) / (high - low)) * 150;
  const dates = REGIONS.map((region) => config.deploymentDates[region]);
  const regionalMax = Math.max(
    1,
    ...REGIONS.map((region) => config.regionalDistribution[region].max),
  );
  const domain: [number, number] = [
    Math.min(...dates.map((d) => dateValue(d.min))),
    Math.max(...dates.map((d) => dateValue(d.max))),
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
          Edit ranges <span aria-hidden="true">↗</span>
        </button>
      </header>
      <div className="input-run-summary">
        <span>2022–{config.yearsToSimulate}</span>
        <span>{config.numSimulations.toLocaleString()} draws</span>
        <span>Seed {config.seed}</span>
      </div>
      <section className="input-panel">
        <div className="input-panel-heading">
          <h3>Operating ranges</h3>
          <span className="range-key">
            <i /> Lower–upper <b /> Minimum–maximum
          </span>
        </div>
        <div className="input-operating-grid">
          {operating.map(({ key, label, unit, scale = 1 }) => (
            <RangeStrip
              key={key}
              label={label}
              range={config.generalInputs[key]}
              format={(v) => `${number(v * scale)} ${unit}`}
            />
          ))}
        </div>
        <p className="control-note">
          Each row has its own scale. These are sampling assumptions, not
          forecast intervals.
        </p>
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
          {[low, (low + high) / 2, high].map((v) => (
            <g key={v}>
              <line
                x1="48"
                x2={chartWidth - 32}
                y1={gy(v)}
                y2={gy(v)}
                stroke="var(--line)"
              />
              <text x="38" y={gy(v) + 4} textAnchor="end">
                {number(v * 100)}%
              </text>
            </g>
          ))}
          {growth.map((r, i) => (
            <g key={years[i]}>
              <title>
                {years[i]}: minimum {number(r.min * 100)}%, lower{" "}
                {number(r.bear * 100)}%, upper {number(r.bull * 100)}%, maximum{" "}
                {number(r.max * 100)}%
              </title>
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
            <span>Shared 0–{number(regionalMax * 100)}% scale</span>
          </div>
          {REGIONS.map((region) => (
            <RangeStrip
              key={region}
              label={region}
              range={config.regionalDistribution[region]}
              domain={[0, regionalMax]}
              format={(v) => `${number(v * 100)}%`}
            />
          ))}
          <p className="control-note">
            Sampled shares are normalized to 100% in each draw.
          </p>
        </section>
        <section className="input-panel">
          <div className="input-panel-heading">
            <h3>Deployment windows</h3>
            <span>Shared timeline</span>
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
                domain={domain}
                format={dateLabel}
              />
            );
          })}
          <p className="control-note">
            All rows span {dateLabel(domain[0])} to {dateLabel(domain[1])}.
          </p>
        </section>
      </div>
    </div>
  );
}
