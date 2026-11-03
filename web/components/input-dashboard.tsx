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
  showDensity = false,
}: {
  label: string;
  range: DistributionRange;
  format: (value: number) => string;
  domain?: [number, number];
  showDensity?: boolean;
}) {
  const [start, end] = domain ?? [range.min, range.max];
  const x = (value: number) =>
    4 + (end === start ? 0.5 : (value - start) / (end - start)) * 292;
  if (showDensity) {
    const center = (range.bear + range.bull) / 2;
    let sigma = Math.abs(range.bull - center);
    if (sigma < 1e-10) sigma = Math.abs(range.max - range.min) / 4;
    const pointMass = sigma < 1e-10 || range.max <= range.min;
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
    return (
      <div className="input-range input-density">
        <div className="input-range-heading">
          <span>{label}</span>
          <strong>Peak {format(center)}</strong>
        </div>
        <svg
          viewBox="0 0 300 66"
          role="img"
          aria-label={`${label} truncated normal distribution. Peak ${format(center)}. Minimum ${format(range.min)}, lower ${format(range.bear)}, upper ${format(range.bull)}, maximum ${format(range.max)}.`}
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
        <div className="input-density-values">
          {(["Minimum", "Lower", "Upper", "Maximum"] as const).map((name) => (
            <span key={name}>
              <small>{name}</small>
              {format(
                range[
                  name === "Minimum"
                    ? "min"
                    : name === "Lower"
                      ? "bear"
                      : name === "Upper"
                        ? "bull"
                        : "max"
                ],
              )}
            </span>
          ))}
        </div>
      </div>
    );
  }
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
          <h3>Operating assumptions</h3>
          <span>Truncated normal</span>
        </div>
        <p className="input-distribution-intro">
          Each draw samples the curve. Lower and upper sit one standard
          deviation either side of the peak; they are not percentiles. Minimum
          and maximum cut off the curve. Sliders on the left move the lower
          point. Growth, regional weights and deployment dates use the same
          sampling rule.
        </p>
        <div className="input-operating-grid">
          {operating.map(({ key, label, unit, scale = 1 }) => (
            <RangeStrip
              key={key}
              label={label}
              range={config.generalInputs[key]}
              format={(v) => `${number(v * scale)} ${unit}`}
              showDensity
            />
          ))}
        </div>
        <p className="control-note">
          Curve height shows relative likelihood. Each row has its own scale.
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
              <title>{`${years[i]}: minimum ${number(r.min * 100)}%, lower ${number(r.bear * 100)}%, upper ${number(r.bull * 100)}%, maximum ${number(r.max * 100)}%`}</title>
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
