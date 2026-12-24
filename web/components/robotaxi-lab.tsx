"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { InputDashboard } from "./input-dashboard";
import { LoadingCar } from "./loading-car";
import { ConfigurationExport } from "./configuration-export";
import { WhatChanged } from "./what-changed";
import { WorkspaceSelect } from "./workspace-select";
import {
  AnimatedDialog,
  AnimatedDisclosure,
  NumberField,
} from "./workspace-ui";
import {
  createScenario,
  DEFAULT_PRESET,
  parseConfiguration,
  updateLowerAssumption,
  type ScenarioPreset,
} from "../lib/configuration";
import { DEFAULT_CONFIG, REGIONS } from "../lib/data";
import { validateConfig } from "../lib/simulation";
import type {
  GeneralInputKey,
  ScenarioSeries,
  SimulationConfig,
  SimulationResult,
  WorkerMessage,
} from "../lib/types";

type MetricKey =
  | "miles"
  | "fleet"
  | "production"
  | "discontinued"
  | "milesPerCar"
  | "vmt"
  | "revenue"
  | "co2"
  | "cars"
  | "pollution"
  | "hours"
  | "years"
  | "gdp";
function cloneConfig(config: SimulationConfig): SimulationConfig {
  return {
    ...config,
    growth: { ...config.growth },
    generalInputs: Object.fromEntries(
      Object.entries(config.generalInputs).map(([key, range]) => [
        key,
        { ...range },
      ]),
    ) as SimulationConfig["generalInputs"],
    growthByYear: Object.fromEntries(
      Object.entries(config.growthByYear).map(([year, range]) => [
        year,
        { ...range },
      ]),
    ),
    regionalDistribution: Object.fromEntries(
      Object.entries(config.regionalDistribution).map(([region, range]) => [
        region,
        { ...range },
      ]),
    ) as SimulationConfig["regionalDistribution"],
    regionalShares: { ...config.regionalShares },
    deploymentDates: Object.fromEntries(
      Object.entries(config.deploymentDates).map(([region, dates]) => [
        region,
        { ...dates },
      ]),
    ) as SimulationConfig["deploymentDates"],
    impact: {
      ...config.impact,
      co2PerMile: Object.fromEntries(
        Object.entries(config.impact.co2PerMile).map(([region, values]) => [
          region,
          { ...values },
        ]),
      ) as SimulationConfig["impact"]["co2PerMile"],
      co2Produced: { ...config.impact.co2Produced },
      productivityPerHour: { ...config.impact.productivityPerHour },
      gdpByRegion: { ...config.impact.gdpByRegion },
    },
    vmt: {
      ...config.vmt,
      arimaOrder: [...config.vmt.arimaOrder] as [number, number, number],
    },
  };
}

function formatCompact(value: number, digits = 1): string {
  const absolute = Math.abs(value);
  if (absolute >= 1e12) return `${(value / 1e12).toFixed(digits)}T`;
  if (absolute >= 1e9) return `${(value / 1e9).toFixed(digits)}B`;
  if (absolute >= 1e6) return `${(value / 1e6).toFixed(digits)}M`;
  if (absolute >= 1e3) return `${(value / 1e3).toFixed(digits)}k`;
  return value.toFixed(digits);
}

function formatDollars(value: number): string {
  return `$${formatCompact(value)}`;
}
function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}
function yearIndex(result: SimulationResult, year: number): number {
  const index = result.years.indexOf(year);
  return index >= 0 ? index : Math.max(0, result.years.length - 1);
}

function quantile(values: number[], probability: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((left, right) => left - right);
  const position = (sorted.length - 1) * probability;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  return lower === upper
    ? sorted[lower]
    : sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

function ScenarioChart({
  years,
  series,
  color,
  formatter = formatCompact,
  selectedIndex,
  onPin,
}: {
  years: number[];
  series: ScenarioSeries;
  color: string;
  formatter?: (value: number) => string;
  selectedIndex?: number;
  onPin?: (index: number) => void;
}) {
  const [preview, setPreview] = useState<{
    index: number;
    pinnedIndex?: number;
  } | null>(null);
  const hoveredIndex =
    preview && preview.pinnedIndex === selectedIndex ? preview.index : null;
  const chartContainer = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(840);
  useEffect(() => {
    const node = chartContainer.current;
    if (!node) return;
    const observer = new ResizeObserver((entries) =>
      setWidth(Math.max(240, entries[0].contentRect.width)),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const height = width < 500 ? 240 : 280;
  const padding = { top: 22, right: 24, bottom: 34, left: 68 };
  const values = [...series.p25, ...series.p75, ...series.average];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, Math.abs(max) * 0.03, 1);
  const yMin = min >= 0 ? 0 : min - span * 0.08;
  const yMax = max === 0 && min === 0 ? 1 : max + span * 0.08;
  const x = (index: number) =>
    padding.left +
    (years.length === 1 ? 0.5 : index / (years.length - 1)) *
      (width - padding.left - padding.right);
  const y = (value: number) =>
    height -
    padding.bottom -
    ((value - yMin) / (yMax - yMin)) * (height - padding.top - padding.bottom);
  const path = (line: number[]) =>
    line
      .map(
        (value, index) =>
          `${index === 0 ? "M" : "L"}${x(index).toFixed(1)},${y(value).toFixed(1)}`,
      )
      .join(" ");
  const band = `${path(series.p75)} ${series.p25
    .slice()
    .reverse()
    .map(
      (value, index) =>
        `L${x(series.p25.length - 1 - index).toFixed(1)},${y(value).toFixed(1)}`,
    )
    .join(" ")} Z`;
  const activeIndex =
    hoveredIndex ?? selectedIndex ?? Math.max(0, years.length - 1);
  const yearTicks = new Set(
    Array.from({ length: width < 500 ? 3 : 6 }, (_, index) =>
      Math.round((index / (width < 500 ? 2 : 5)) * (years.length - 1)),
    ),
  );
  const ticks = (width < 500 ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]).map(
    (fraction) => yMin + (yMax - yMin) * fraction,
  );
  const pointerIndex = (event: React.MouseEvent<SVGRectElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const fraction = Math.min(
      1,
      Math.max(0, (event.clientX - bounds.left) / bounds.width),
    );
    return Math.round(fraction * Math.max(years.length - 1, 0));
  };

  return (
    <div className="chart-wrap" ref={chartContainer}>
      <div className="chart-stage">
        <svg
          className="chart"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Mean forecast and middle 50% uncertainty band. Use the reporting-year slider to inspect values."
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y(tick)}
                y2={y(tick)}
                className="chart-grid"
              />
              <text
                x={padding.left - 12}
                y={y(tick) + 4}
                textAnchor="end"
                className="chart-label"
              >
                {formatter(tick)}
              </text>
            </g>
          ))}
          <path d={band} fill={color} opacity="0.13" />
          {years.length === 1 && (
            <line
              x1={x(0)}
              x2={x(0)}
              y1={y(series.p25[0])}
              y2={y(series.p75[0])}
              stroke={color}
              strokeWidth="4"
              opacity=".5"
            />
          )}
          <path
            d={path(series.p75)}
            fill="none"
            stroke="#ff6b6b"
            strokeWidth="1.4"
            opacity="0.8"
            strokeDasharray="5 5"
          />
          <path
            d={path(series.p25)}
            fill="none"
            stroke="#ff6b6b"
            strokeWidth="1.4"
            opacity="0.8"
            strokeDasharray="5 5"
          />
          <path
            d={path(series.average)}
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="chart-average"
          />
          {years.map((year, index) =>
            yearTicks.has(index) ? (
              <text
                key={year}
                x={x(index)}
                y={height - 9}
                textAnchor="middle"
                className="chart-label"
              >
                {year}
              </text>
            ) : null,
          )}
          <line
            x1={x(activeIndex)}
            x2={x(activeIndex)}
            y1={padding.top}
            y2={height - padding.bottom}
            className="chart-cursor"
            opacity={hoveredIndex === null ? 0.35 : 0.9}
          />
          <circle
            cx={x(activeIndex)}
            cy={y(series.average[activeIndex])}
            r="5"
            fill={color}
            className="chart-point"
          />
          <rect
            x={padding.left}
            y={padding.top}
            width={width - padding.left - padding.right}
            height={height - padding.top - padding.bottom}
            fill="transparent"
            onMouseMove={(event) =>
              setPreview({
                index: pointerIndex(event),
                pinnedIndex: selectedIndex,
              })
            }
            onMouseLeave={() => setPreview(null)}
            onClick={(event) => onPin?.(pointerIndex(event))}
            aria-hidden="true"
          />
        </svg>
        <div
          aria-hidden={hoveredIndex === null}
          className={`chart-tooltip ${hoveredIndex === null ? "is-hidden" : ""}`}
          style={{
            left: `${Math.min(82, Math.max(18, (x(activeIndex) / width) * 100))}%`,
          }}
        >
          <strong>{years[activeIndex]}</strong>
          <span>Mean {formatter(series.average[activeIndex])}</span>
          <span>
            P25–P75 {formatter(series.p25[activeIndex])}–
            {formatter(series.p75[activeIndex])}
          </span>
        </div>
      </div>
      <div className="chart-legend">
        <span className="legend-line" style={{ backgroundColor: color }} /> mean{" "}
        <span className="legend-band" style={{ backgroundColor: color }} />{" "}
        middle 50%{" "}
        <span className="legend-hint">hover to preview · click to pin</span>
      </div>
    </div>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="slider-field">
      <span className="field-label">
        <span>{label}</span>
        <em>{display}</em>
      </span>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={display}
        aria-describedby="lower-assumption-help"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function LoadingPanel({
  status,
  draws,
  onCancel,
  compact,
}: {
  status: string;
  draws: number;
  onCancel: () => void;
  compact: boolean;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const started = performance.now();
    const timer = window.setInterval(
      () => setElapsed((performance.now() - started) / 1000),
      250,
    );
    return () => window.clearInterval(timer);
  }, []);
  return (
    <section
      className={`loading-panel ${compact ? "compact" : ""}`}
      aria-label="Simulation progress"
    >
      {!compact && (
        <div className="loading-visual">
          <LoadingCar paused={paused} />
        </div>
      )}
      <div className="loading-copy">
        <p role={compact ? undefined : "status"}>{status}</p>
        <span className="run-meta">
          {draws.toLocaleString()} draws · {Math.floor(elapsed)}s
        </span>
      </div>
      <div className="loading-actions">
        {!compact && (
          <button
            className="text-button"
            aria-pressed={paused}
            onClick={() => setPaused(!paused)}
          >
            {paused ? "Resume motion" : "Pause motion"}
          </button>
        )}
        <button className="secondary-button" onClick={onCancel}>
          Cancel run
        </button>
      </div>
    </section>
  );
}

const EDITOR_SECTIONS: Record<string, string> = {
  generalInputs: "Operating ranges",
  growthByYear: "Annual growth",
  regionalDistribution: "Regional production",
  deploymentDates: "Deployment dates",
  impact: "Environment & productivity",
  vmt: "US vehicle miles",
  run: "Run settings",
  json: "Import / export",
};
const FIELD_LABELS: Record<string, string> = {
  bear: "Lower",
  bull: "Upper",
  min: "Minimum",
  max: "Maximum",
  "Price/Mile": "Non-Asia fare · USD / mile",
  "Price/Mile Asia": "Asia fare · USD / mile",
  "Costs/Mile": "Operating cost · USD / mile",
  "Hours/day": "Hours per day",
  "Days/week": "Operating days per week",
  "Miles/hour": "Average speed · miles / hour",
  "% ocupacy": "Occupancy · %",
  "Network Participation": "Participation · %",
  "Platform fee": "Platform fee · %",
  "Car Lifespan": "Vehicle lifespan · years",
  co2PerMile: "Emissions · g CO₂ / mile",
  co2Produced: "Baseline emissions · tonnes CO₂ / year",
  productivityPerHour: "Productivity · USD / hour",
  gdpByRegion: "Regional GDP · USD / year",
  yearsToSimulate: "End year",
  numSimulations: "Monte Carlo draws",
  seed: "Random seed",
  enabled: "Enable US VMT",
  arimaOrder: "ARIMA order",
  alaCostPerGallon: "Pollution cost · USD / gallon",
  usaMpg: "US fuel economy · miles / gallon",
  carsUsa: "US vehicle stock",
  avgMilesCar: "US miles per car / year",
  hoursInYear: "Hours per year",
  ice: "ICE",
  ev: "EV",
};
function fieldLabel(key: string) {
  return FIELD_LABELS[key] ?? key.replace(/([a-z])([A-Z])/g, "$1 $2");
}

function AdvancedEditor({
  configJson,
  setConfigJson,
  jsonError,
  onApply,
  onClose,
}: {
  configJson: string;
  setConfigJson: (value: string) => void;
  jsonError: string;
  onApply: () => boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState("generalInputs");
  const [fileError, setFileError] = useState("");
  const content = useRef<HTMLDivElement>(null);
  const jsonInput = useRef<HTMLTextAreaElement>(null);
  let draft: Record<string, unknown> | null = null;
  try {
    const parsed: unknown = JSON.parse(configJson);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
      draft = parsed as Record<string, unknown>;
  } catch {
    /* Keep invalid JSON editable. */
  }
  const change = (path: string[], value: unknown) => {
    if (!draft) return;
    const next = structuredClone(draft);
    let target = next;
    for (const key of path.slice(0, -1))
      target = target[key] as Record<string, unknown>;
    target[path.at(-1)!] = value;
    setConfigJson(JSON.stringify(next, null, 2));
  };
  const selectTab = (key: string) => {
    setTab(key);
    if (content.current) content.current.scrollTop = 0;
  };
  const fields = (value: unknown, path: string[]): React.ReactNode => {
    if (value && typeof value === "object") {
      const range = "min" in value && "max" in value;
      return (
        <div className={range ? "range-fields" : "nested-fields"}>
          {Object.entries(value).map(([key, child]) => {
            const id = `field-${encodeURIComponent(path.concat(key).join("-"))}`;
            const nested = child !== null && typeof child === "object";
            const label =
              path[0] === "deploymentDates"
                ? ((
                    {
                      min: "Earliest",
                      bear: "Lower estimate",
                      bull: "Upper estimate",
                      max: "Latest",
                    } as Record<string, string>
                  )[key] ?? fieldLabel(key))
                : fieldLabel(key);
            return nested ? (
              <fieldset className="advanced-group" key={key}>
                <legend>{label}</legend>
                {fields(child, [...path, key])}
              </fieldset>
            ) : (
              <div className="advanced-field" key={key}>
                <label htmlFor={id}>{label}</label>
                {fields(child, [...path, key])}
              </div>
            );
          })}
        </div>
      );
    }
    const id = `field-${encodeURIComponent(path.join("-"))}`;
    if (path[0] === "deploymentDates" && typeof value === "string") {
      const [day, month, year] = value.split("/");
      return (
        <input
          id={id}
          type="date"
          value={
            year && month && day
              ? `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`
              : ""
          }
          onChange={(event) => {
            const [y, m, d] = event.target.value.split("-");
            change(path, y && m && d ? `${d}/${m}/${y}` : "");
          }}
        />
      );
    }
    if (typeof value === "boolean")
      return (
        <input
          id={id}
          type="checkbox"
          checked={value}
          onChange={(event) => change(path, event.target.checked)}
        />
      );
    if (typeof value === "number" || value === null) {
      const percent =
        path[0] === "growthByYear" ||
        path[0] === "regionalDistribution" ||
        (path[0] === "generalInputs" &&
          ["Network Participation", "Platform fee", "% ocupacy"].includes(
            path[1],
          ));
      const scale = percent ? 100 : 1;
      const displayed =
        value === null
          ? NaN
          : percent
            ? Number((value * scale).toPrecision(12))
            : value;
      const decimals = String(displayed).split(".")[1]?.length ?? 0;
      const step = Math.min(
        percent ? 0.1 : Math.abs(displayed) < 1 ? 0.01 : 1,
        10 ** -Math.min(decimals, 6),
      );
      return (
        <NumberField
          id={id}
          hideLabel
          label={path.slice(1).map(fieldLabel).join(" · ")}
          value={displayed}
          step={step}
          unit={percent ? "%" : undefined}
          onChange={(next) =>
            change(path, Number.isFinite(next) ? next / scale : null)
          }
        />
      );
    }
    return (
      <input
        id={id}
        type="text"
        value={String(value ?? "")}
        onChange={(event) => change(path, event.target.value)}
      />
    );
  };
  const note =
    tab === "generalInputs"
      ? "Minimum ≤ lower ≤ upper ≤ maximum."
      : tab === "growthByYear"
        ? "Annual vehicle production growth, shown as percentages."
        : tab === "regionalDistribution"
          ? "Regional production shares. Each draw is normalized to 100%."
          : tab === "deploymentDates"
            ? "Regional deployment windows, earliest to latest."
            : tab === "run"
              ? "The seed makes runs reproducible."
              : tab === "json"
                ? "Import a JSON configuration or edit it below."
                : "";
  return (
    <AnimatedDialog
      title="Advanced assumptions"
      className="advanced-modal"
      onDismiss={onClose}
    >
      {(close) => (
        <>
          <div className="editor-layout">
            <nav className="editor-nav" aria-label="Assumption sections">
              {Object.entries(EDITOR_SECTIONS).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-current={tab === key ? "page" : undefined}
                  onClick={() => selectTab(key)}
                >
                  {label}
                </button>
              ))}
            </nav>
            <div className="editor-mobile-nav">
              <WorkspaceSelect
                label="Assumption section"
                value={tab}
                options={Object.entries(EDITOR_SECTIONS).map(
                  ([value, label]) => ({ value, label }),
                )}
                onChange={selectTab}
              />
            </div>
            <div className="editor-content" ref={content}>
              <h3>{EDITOR_SECTIONS[tab]}</h3>
              {note && <p className="control-note">{note}</p>}
              {tab === "json" ? (
                <>
                  <div className="import-export">
                    <label className="import-label">
                      Import JSON
                      <input
                        type="file"
                        accept=".json,application/json"
                        onChange={async (event) => {
                          const file = event.target.files?.[0];
                          if (!file) return;
                          try {
                            setConfigJson(await file.text());
                            setFileError("");
                          } catch {
                            setFileError(
                              "Could not read that file. Try again.",
                            );
                          }
                        }}
                      />
                    </label>
                    <ConfigurationExport
                      json={configJson}
                      onSelect={() => {
                        jsonInput.current?.focus();
                        jsonInput.current?.select();
                      }}
                    />
                  </div>
                  <label className="sr-only" htmlFor="config-json">
                    Simulation configuration JSON
                  </label>
                  <textarea
                    ref={jsonInput}
                    id="config-json"
                    value={configJson}
                    onChange={(event) => setConfigJson(event.target.value)}
                    spellCheck={false}
                  />
                </>
              ) : draft ? (
                tab === "run" ? (
                  <div className="run-settings">
                    <NumberField
                      label="End year"
                      controls
                      min={2022}
                      max={2050}
                      value={
                        draft.yearsToSimulate === null
                          ? NaN
                          : Number(draft.yearsToSimulate)
                      }
                      onChange={(value) =>
                        change(
                          ["yearsToSimulate"],
                          Number.isFinite(value) ? value : null,
                        )
                      }
                    />
                    <NumberField
                      label="Monte Carlo draws"
                      controls
                      min={50}
                      max={5000}
                      step={50}
                      value={
                        draft.numSimulations === null
                          ? NaN
                          : Number(draft.numSimulations)
                      }
                      onChange={(value) =>
                        change(
                          ["numSimulations"],
                          Number.isFinite(value) ? value : null,
                        )
                      }
                    />
                    <NumberField
                      label="Random seed"
                      min={0}
                      max={4294967295}
                      value={draft.seed === null ? NaN : Number(draft.seed)}
                      onChange={(value) =>
                        change(["seed"], Number.isFinite(value) ? value : null)
                      }
                    />
                  </div>
                ) : (
                  fields(draft[tab], [tab])
                )
              ) : (
                <p role="alert">
                  Invalid JSON. Open Import / export to correct it.
                </p>
              )}
            </div>
          </div>
          <footer className="modal-footer">
            <span
              className={jsonError || fileError ? "validation" : "control-note"}
              role={jsonError || fileError ? "alert" : undefined}
            >
              {jsonError || fileError || ""}
            </span>
            <button
              type="button"
              className="primary-button"
              onClick={() => {
                if (onApply()) close();
              }}
            >
              Apply changes
            </button>
          </footer>
        </>
      )}
    </AnimatedDialog>
  );
}

function getMetric(
  result: SimulationResult,
  metric: MetricKey,
): {
  title: string;
  unit: string;
  color: string;
  series: ScenarioSeries | null;
  formatter: (value: number) => string;
} {
  switch (metric) {
    case "revenue":
      return {
        title: "Tesla platform revenue",
        unit: "USD / year",
        color: "#7bc7a4",
        series: result.revenue,
        formatter: formatDollars,
      };
    case "fleet":
      return {
        title: "Tesla fleet in service",
        unit: "vehicles in service",
        color: "#77a8d7",
        series: result.fleet,
        formatter: formatCompact,
      };
    case "production":
      return {
        title: "Tesla production",
        unit: "vehicles / year",
        color: "#8aaed2",
        series: result.production,
        formatter: formatCompact,
      };
    case "discontinued":
      return {
        title: "Vehicles retired",
        unit: "vehicles / year",
        color: "#657f9a",
        series: result.discontinued,
        formatter: formatCompact,
      };
    case "milesPerCar":
      return {
        title: "Miles per participating car",
        unit: "miles / car / year",
        color: "#9da7df",
        series: result.milesPerCar,
        formatter: formatCompact,
      };
    case "co2":
      return {
        title: "CO₂ avoided",
        unit: "tonnes / year",
        color: "#e9b86b",
        series: result.co2Saved,
        formatter: formatCompact,
      };
    case "cars":
      return {
        title: "Cars displaced",
        unit: "vehicles / year",
        color: "#cf8de1",
        series: result.carsDisplaced,
        formatter: formatCompact,
      };
    case "pollution":
      return {
        title: "US pollution savings",
        unit: "USD / year",
        color: "#d67fa5",
        series: result.pollutionSavings,
        formatter: formatDollars,
      };
    case "hours":
      return {
        title: "Hours unlocked",
        unit: "hours / year",
        color: "#6cc4cc",
        series: result.hoursSaved,
        formatter: formatCompact,
      };
    case "years":
      return {
        title: "Person-years unlocked",
        unit: "person-years / year",
        color: "#6fa4a6",
        series: result.yearsSaved,
        formatter: formatCompact,
      };
    case "gdp":
      return {
        title: "Potential GDP",
        unit: "USD / year",
        color: "#d99d77",
        series: result.extraGdp,
        formatter: formatDollars,
      };
    case "vmt":
      return {
        title: "US VMT share",
        unit: "annual share",
        color: "#b3c777",
        series: result.usPercentageVmt,
        formatter: formatPercent,
      };
    default:
      return {
        title: "Robotaxi miles",
        unit: "miles / year",
        color: "#cc0000",
        series: result.robotaxiMiles,
        formatter: formatCompact,
      };
  }
}

const metricItems: {
  key: MetricKey;
  label: string;
  note: string;
  category: "Network" | "Economics" | "Impact";
}[] = [
  {
    key: "miles",
    label: "Robotaxi miles",
    note: "network demand",
    category: "Network",
  },
  {
    key: "fleet",
    label: "Fleet in service",
    note: "vehicles",
    category: "Network",
  },
  {
    key: "production",
    label: "Production",
    note: "vehicles built",
    category: "Network",
  },
  {
    key: "discontinued",
    label: "Retirements",
    note: "vehicles retired",
    category: "Network",
  },
  {
    key: "milesPerCar",
    label: "Miles per car",
    note: "operating intensity",
    category: "Network",
  },
  { key: "vmt", label: "US VMT share", note: "coverage", category: "Network" },
  {
    key: "revenue",
    label: "Platform revenue",
    note: "Tesla economics",
    category: "Economics",
  },
  { key: "co2", label: "CO₂ avoided", note: "emissions", category: "Impact" },
  {
    key: "cars",
    label: "Cars displaced",
    note: "mobility",
    category: "Impact",
  },
  {
    key: "pollution",
    label: "Pollution savings",
    note: "US externality",
    category: "Impact",
  },
  { key: "hours", label: "Hours unlocked", note: "time", category: "Impact" },
  {
    key: "years",
    label: "Person-years",
    note: "time conversion",
    category: "Impact",
  },
  {
    key: "gdp",
    label: "Potential GDP",
    note: "productivity",
    category: "Impact",
  },
];

export function RobotaxiLab() {
  const [config, setConfig] = useState<SimulationConfig>(() =>
    cloneConfig(DEFAULT_CONFIG),
  );
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [lastRunConfig, setLastRunConfig] = useState<SimulationConfig | null>(
    null,
  );
  const [targetYear, setTargetYear] = useState(2030);
  const [status, setStatus] = useState("");
  const [running, setRunning] = useState(false);
  const [canvasView, setCanvasView] = useState<"inputs" | "results">("inputs");
  const [activeMetric, setActiveMetric] = useState<MetricKey>("miles");
  const [mobileInputs, setMobileInputs] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [changesOpen, setChangesOpen] = useState(false);
  const [configJson, setConfigJson] = useState(() =>
    JSON.stringify(DEFAULT_CONFIG, null, 2),
  );
  const [jsonError, setJsonError] = useState("");
  const [runNumber, setRunNumber] = useState(0);
  const [activeDraws, setActiveDraws] = useState(DEFAULT_CONFIG.numSimulations);
  const advancedBaseline = useRef(JSON.stringify(DEFAULT_CONFIG));
  const workerRef = useRef<Worker | null>(null);
  const errors = useMemo(() => validateConfig(config), [config]);
  const selectedYear = result?.years.includes(targetYear)
    ? targetYear
    : (result?.years.at(-1) ?? 2030);
  const selectedIndex = result ? yearIndex(result, selectedYear) : 0;
  const configSignature = JSON.stringify(config);
  const draftChanged = Boolean(
    lastRunConfig && configSignature !== JSON.stringify(lastRunConfig),
  );
  const preset =
    (["updated", "base", "conservative", "aggressive"] as const).find(
      (key) => configSignature === JSON.stringify(createScenario(key)),
    ) ?? "custom";
  const unapplied =
    advancedBaseline.current === configSignature &&
    configJson !== JSON.stringify(config, null, 2);
  useEffect(
    () => () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    },
    [],
  );
  const run = () => {
    if (errors.length || running) return;
    const snapshot = cloneConfig(config);
    workerRef.current?.terminate();
    const worker = new Worker(
      new URL("../lib/simulation.worker.ts", import.meta.url),
    );
    workerRef.current = worker;
    setMobileInputs(false);
    setRunning(true);
    setCanvasView("results");
    setActiveDraws(snapshot.numSimulations);
    setStatus("Preparing model");
    worker.onmessage = (event: MessageEvent<WorkerMessage>) => {
      if (workerRef.current !== worker) return;
      const message = event.data;
      if (message.type === "progress") setStatus(message.label);
      else if (message.type === "success") {
        setResult(message.result);
        setLastRunConfig(snapshot);
        setRunNumber((value) => value + 1);
        setRunning(false);
        setStatus(
          `Completed in ${(message.result.runtimeMs / 1000).toFixed(2)}s`,
        );
        workerRef.current = null;
        worker.terminate();
      } else {
        setRunning(false);
        setStatus(message.message);
        workerRef.current = null;
        worker.terminate();
      }
    };
    worker.onerror = () => {
      if (workerRef.current !== worker) return;
      setRunning(false);
      setStatus("Run failed. Try again.");
      workerRef.current = null;
      worker.terminate();
    };
    worker.postMessage({ config: snapshot });
  };
  const cancel = () => {
    workerRef.current?.terminate();
    workerRef.current = null;
    setRunning(false);
    setStatus("Run cancelled.");
  };
  const openAdvanced = () => {
    if (advancedBaseline.current !== configSignature) {
      setConfigJson(JSON.stringify(config, null, 2));
      setJsonError("");
      advancedBaseline.current = configSignature;
    }
    setAdvancedOpen(true);
  };
  const applyJson = () => {
    try {
      const next = parseConfiguration(configJson);
      setConfig(next);
      setConfigJson(JSON.stringify(next, null, 2));
      advancedBaseline.current = JSON.stringify(next);
      setJsonError("");
      if (!running) setStatus("");
      return true;
    } catch (error) {
      setJsonError(
        error instanceof Error ? error.message : "Invalid configuration.",
      );
      return false;
    }
  };
  const update = (key: GeneralInputKey, value: number) => {
    setConfig((current) => updateLowerAssumption(current, key, value));
    if (!running) setStatus("");
  };
  const choosePreset = (key: ScenarioPreset) => {
    const next = createScenario(key);
    setConfig(next);
    setConfigJson(JSON.stringify(next, null, 2));
    advancedBaseline.current = JSON.stringify(next);
    setJsonError("");
    if (!running) setStatus("");
  };
  const simpleField = (
    key: GeneralInputKey,
    label: string,
    step: number,
    display: (value: number) => string,
  ) => {
    const range = config.generalInputs[key];
    return (
      <SliderField
        label={label}
        value={range.bear}
        min={range.min}
        max={range.bull}
        step={step}
        display={display(range.bear)}
        onChange={(value) => update(key, value)}
      />
    );
  };
  return (
    <div
      className="app-shell"
      onPointerDownCapture={() => {
        document.documentElement.dataset.input = "pointer";
      }}
      onKeyDownCapture={() => {
        document.documentElement.dataset.input = "keyboard";
      }}
    >
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Robotaxi thesis lab">
          <img src="/uncertainty-mark.svg" alt="" width="32" height="32" />
          <strong>Robotaxi thesis lab</strong>
        </a>
        <nav className="topbar-links" aria-label="Resources">
          <a
            className="text-button"
            href="https://miguelcorderocollar.com/documents/Tesla%20Robotaxi%20-%20Master%20Thesis.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            Thesis <span aria-hidden="true">↗</span>
          </a>
          <button
            type="button"
            className="text-button"
            onClick={() => setInfoOpen(true)}
          >
            Info <span aria-hidden="true">ⓘ</span>
          </button>
        </nav>
      </header>
      <div className="app-grid" id="top">
        <button
          type="button"
          className="mobile-input-toggle secondary-button"
          aria-expanded={mobileInputs}
          aria-controls="assumptions"
          onClick={() => setMobileInputs(!mobileInputs)}
        >
          Assumptions <span aria-hidden="true">{mobileInputs ? "−" : "+"}</span>
        </button>
        <aside
          className={`controls-panel ${mobileInputs ? "mobile-open" : ""}`}
          id="assumptions"
          aria-label="Model assumptions"
        >
          <div className="controls-heading">
            <h2>Assumptions</h2>
            <button
              type="button"
              className="text-button reset-button"
              onClick={() => choosePreset(DEFAULT_PRESET)}
            >
              Reset
            </button>
          </div>
          <div className="preset-select">
            <WorkspaceSelect
              label="Starting point"
              value={preset}
              options={[
                { value: "updated", label: "Updated, Dec 2026" },
                { value: "base", label: "Original thesis, 2021" },
                { value: "conservative", label: "Thesis, conservative" },
                { value: "aggressive", label: "Thesis, aggressive" },
                {
                  value: "custom",
                  label: "Custom assumptions",
                  disabled: true,
                },
              ]}
              onChange={(value) => choosePreset(value as ScenarioPreset)}
            />
            <button
              type="button"
              className="text-button what-changed-trigger"
              onClick={() => setChangesOpen(true)}
            >
              What changed since 2021
            </button>
          </div>
          <div className="simple-fields">
            <p className="sr-only" id="lower-assumption-help">
              Edits the lower assumption of a sampled range. Advanced
              assumptions contains the minimum, upper and maximum values.
            </p>
            {simpleField(
              "Network Participation",
              "Participation",
              0.01,
              formatPercent,
            )}
            {simpleField(
              "Hours/day",
              "Hours per day",
              0.5,
              (value) => `${value.toFixed(1)} h`,
            )}
            {simpleField(
              "Price/Mile",
              "Non-Asia fare",
              0.05,
              (value) => `$${value.toFixed(2)} / mi`,
            )}
          </div>
          <AnimatedDisclosure
            className="more-inputs"
            summary="More operating inputs"
          >
            <div className="disclosure-content">
              {simpleField("% ocupacy", "Occupancy", 0.01, formatPercent)}
              {simpleField("Platform fee", "Platform fee", 0.01, formatPercent)}
              <p className="control-note">
                <button
                  className="inline-button"
                  onClick={() => setInfoOpen(true)}
                >
                  About ranges
                </button>
              </p>
            </div>
          </AnimatedDisclosure>
          <button
            className="secondary-button advanced-trigger"
            onClick={openAdvanced}
          >
            Advanced assumptions <span aria-hidden="true">↗</span>
          </button>
          {unapplied && (
            <button
              className="text-button unapplied-note"
              onClick={openAdvanced}
            >
              Unapplied editor changes
            </button>
          )}
          <div className="run-area">
            <button
              type="button"
              className="run-button primary-button"
              onClick={run}
              disabled={running || errors.length > 0}
            >
              {running ? "Running…" : "Run simulation"}
              <span aria-hidden="true">↗</span>
            </button>
            <p className="run-shape">
              2022–{config.yearsToSimulate} ·{" "}
              {config.numSimulations.toLocaleString()} draws
            </p>
            <div className="run-status" aria-live="polite">
              {(!running || result) &&
              status &&
              !status.startsWith("Completed") ? (
                <p className="status-copy">{status}</p>
              ) : draftChanged ? (
                <p className="stale-note">Inputs changed. Run to update.</p>
              ) : !running && status ? (
                <p
                  key={status}
                  className={
                    status.startsWith("Completed") ? "sr-only" : "status-copy"
                  }
                >
                  {status}
                </p>
              ) : null}
            </div>
            {errors.length > 0 && (
              <p className="validation" role="alert">
                {errors.join(" ")}
              </p>
            )}
          </div>
        </aside>
        <main
          className="results-canvas"
          id="results"
          aria-label="Model workspace"
        >
          <h1 className="sr-only">Simulation workspace</h1>
          <div
            className="canvas-view-switch"
            role="group"
            aria-label="Workspace view"
          >
            <button
              type="button"
              aria-pressed={canvasView === "inputs"}
              onClick={() => setCanvasView("inputs")}
            >
              Inputs
            </button>
            <button
              type="button"
              aria-pressed={canvasView === "results"}
              onClick={() => setCanvasView("results")}
            >
              Results
            </button>
          </div>
          {canvasView === "inputs" ? (
            <InputDashboard
              config={config}
              stale={draftChanged}
              hasResult={Boolean(result)}
              onAdvanced={openAdvanced}
            />
          ) : (
            <>
              <div className="result-toolbar">
                <div className="metric-select">
                  <WorkspaceSelect
                    label="Measure"
                    value={activeMetric}
                    options={metricItems.map((item) => ({
                      value: item.key,
                      label: item.label,
                      group: item.category,
                    }))}
                    onChange={(value) => setActiveMetric(value as MetricKey)}
                  />
                </div>
                {running && result && (
                  <LoadingPanel
                    status={status}
                    draws={activeDraws}
                    onCancel={cancel}
                    compact
                  />
                )}
              </div>
              {running && !result && (
                <LoadingPanel
                  status={status}
                  draws={activeDraws}
                  onCancel={cancel}
                  compact={false}
                />
              )}
              {result ? (
                <div
                  className="completed-result"
                  key={runNumber}
                  aria-busy={running}
                >
                  <ResultsDashboard
                    result={result}
                    activeMetric={activeMetric}
                    selectedIndex={selectedIndex}
                    selectedYear={selectedYear}
                    onPin={(index) => setTargetYear(result.years[index])}
                    onYear={setTargetYear}
                    runConfig={lastRunConfig!}
                    stale={draftChanged}
                    onAdvanced={openAdvanced}
                  />
                  <footer className="app-footer">
                    <span>
                      {result.sampleSize.toLocaleString()} draws · seed{" "}
                      {result.seed}
                    </span>
                    <span>
                      {(result.runtimeMs / 1000).toFixed(2)}s ·{" "}
                      {draftChanged ? "Previous run" : "Completed run"}
                    </span>
                  </footer>
                </div>
              ) : !running ? (
                <section className="empty-state" aria-label="No simulation yet">
                  <div className="empty-chart" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={run}
                    disabled={errors.length > 0}
                  >
                    Run {preset === "base" ? "original thesis" : "simulation"}{" "}
                    <span aria-hidden="true">↗</span>
                  </button>
                </section>
              ) : null}
            </>
          )}
        </main>
      </div>
      {advancedOpen && (
        <AdvancedEditor
          configJson={configJson}
          setConfigJson={(value) => {
            setConfigJson(value);
            setJsonError("");
          }}
          jsonError={jsonError}
          onApply={applyJson}
          onClose={() => setAdvancedOpen(false)}
        />
      )}
      {infoOpen && <InfoDialog onClose={() => setInfoOpen(false)} />}
      {changesOpen && <WhatChanged onClose={() => setChangesOpen(false)} />}
    </div>
  );
}

function ResultsDashboard({
  result,
  activeMetric,
  selectedYear,
  selectedIndex,
  onPin,
  onYear,
  runConfig,
  stale,
  onAdvanced,
}: {
  result: SimulationResult;
  activeMetric: MetricKey;
  selectedYear: number;
  selectedIndex: number;
  onPin: (index: number) => void;
  onYear: (year: number) => void;
  runConfig: SimulationConfig;
  stale: boolean;
  onAdvanced: () => void;
}) {
  const active = getMetric(result, activeMetric);
  const series = active.series;
  const regional = [
    "miles",
    "fleet",
    "revenue",
    "co2",
    "hours",
    "years",
    "gdp",
  ].includes(activeMetric);
  const coverage = ["cars", "pollution", "vmt"].includes(activeMetric)
    ? "United States"
    : activeMetric === "co2"
      ? "USA · Europe · China"
      : activeMetric === "gdp"
        ? REGIONS.filter(
            (region) =>
              runConfig.impact.productivityPerHour[region] !== undefined,
          ).join(" · ")
        : "All regions";
  return (
    <>
      {series ? (
        <>
          <section className="hero-panel" aria-label={active.title}>
            <div className="metric-context">
              <span>{active.unit}</span>
              <span>
                {coverage}
                {stale && <span className="stale-note"> · Previous run</span>}
              </span>
            </div>
            <div className="result-summary">
              <div>
                <strong className="focal-value">
                  {active.formatter(series.average[selectedIndex])}
                </strong>
                <span className="summary-label">
                  Mean ·{" "}
                  {activeMetric === "milesPerCar" ? "per year" : selectedYear}
                </span>
              </div>
              <div className="interval-value">
                <strong>
                  {active.formatter(series.p25[selectedIndex])} –{" "}
                  {active.formatter(series.p75[selectedIndex])}
                </strong>
                <span className="summary-label">Middle 50%</span>
              </div>
            </div>
            {activeMetric === "milesPerCar" ? (
              <p className="control-note">
                Operating intensity is constant across the modeled years.
              </p>
            ) : (
              <>
                <ScenarioChart
                  years={result.years}
                  series={series}
                  color="#ff7777"
                  formatter={active.formatter}
                  selectedIndex={selectedIndex}
                  onPin={onPin}
                />
                <div className="year-control">
                  <span>{result.years[0]}</span>
                  <input
                    type="range"
                    aria-label="Pinned reporting year"
                    min={result.years[0]}
                    max={result.years.at(-1)}
                    value={selectedYear}
                    onChange={(event) => onYear(Number(event.target.value))}
                  />
                  <span>{result.years.at(-1)}</span>
                </div>
              </>
            )}
          </section>
          {regional && (
            <AnimatedDisclosure
              className="result-details"
              key={`regions-${activeMetric}`}
              summary={
                <>
                  Regional breakdown <span>{selectedYear}</span>
                </>
              }
            >
              <div className="disclosure-content">
                <RegionalBars
                  result={result}
                  selectedIndex={selectedIndex}
                  metric={activeMetric}
                  runConfig={runConfig}
                />
              </div>
            </AnimatedDisclosure>
          )}
          {activeMetric === "revenue" && (
            <AnimatedDisclosure
              className="result-details"
              summary={
                <>
                  Owner annual revenue <span>Distribution</span>
                </>
              }
            >
              <div className="disclosure-content">
                <OwnerLedger result={result} />
              </div>
            </AnimatedDisclosure>
          )}
          {activeMetric === "cars" && (
            <AnimatedDisclosure
              className="result-details"
              summary={
                <>
                  Vehicles displaced per Robotaxi{" "}
                  <span>{Math.min(2030, result.years.at(-1)!)} basis</span>
                </>
              }
            >
              <div className="disclosure-content">
                <MiniHistogram
                  label="Displacement coefficient"
                  values={result.displacementCoefficient}
                  color="#ff7777"
                  domain={[
                    Math.min(...result.displacementCoefficient),
                    Math.max(...result.displacementCoefficient),
                  ]}
                  formatter={(value) => value.toFixed(1)}
                />
                <p className="control-note">
                  Vehicles displaced per participating Robotaxi. This
                  distribution uses the stated basis year, independent of the
                  reporting-year control.
                </p>
              </div>
            </AnimatedDisclosure>
          )}
          <AnimatedDisclosure
            className="result-details"
            key={`table-${activeMetric}`}
            summary={
              <>
                Annual data <span>Mean · P25 · P75</span>
              </>
            }
          >
            <div className="disclosure-content">
              <DataTable result={result} metric={activeMetric} />
            </div>
          </AnimatedDisclosure>
          <AnimatedDisclosure
            className="result-details"
            key={`definition-${activeMetric}`}
            summary="Definition & uncertainty"
          >
            <div className="disclosure-content chart-definition">
              <p>{metricDescription(activeMetric)}</p>
              <p>
                The band contains the middle 50% of outcomes. It is not a
                confidence interval or the full range.
              </p>
            </div>
          </AnimatedDisclosure>
        </>
      ) : (
        <section className="unavailable">
          <h2>US VMT is disabled</h2>
          <button className="secondary-button" onClick={onAdvanced}>
            Enable in Advanced assumptions <span aria-hidden="true">↗</span>
          </button>
        </section>
      )}
    </>
  );
}

function InfoDialog({ onClose }: { onClose: () => void }) {
  return (
    <AnimatedDialog
      title="About this project"
      className="info-modal"
      onDismiss={onClose}
    >
      {(close) => (
        <>
          <div className="info-content">
            <section>
              <h3>From Python to the web</h3>
              <p>
                This is an interactive visualization of Miguel Cordero Collar’s
                master’s thesis on a possible Tesla Robotaxi network. The
                original thesis used a Python model. We brought it to the web so
                anyone can explore its assumptions and results without setting
                up Python or running a notebook.
              </p>
              <p>
                The web version runs the simulation in your browser. You can
                change the inputs, compare outcomes and inspect the uncertainty.
                The original Python notebook and source data are in the
                repository.
              </p>
              <div className="info-resource-links">
                <a
                  className="secondary-button"
                  href="https://miguelcorderocollar.com/documents/Tesla%20Robotaxi%20-%20Master%20Thesis.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Read the thesis <span aria-hidden="true">↗</span>
                </a>
                <a
                  className="secondary-button"
                  href="https://github.com/miguelcorderocollar/thesis-robotaxi_simulation"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View on GitHub <span aria-hidden="true">↗</span>
                </a>
              </div>
            </section>
            <section>
              <h3>Two predictions</h3>
              <p>
                The site opens with a prediction updated in December 2026. It
                uses what really happened up to now and new estimates for the
                years ahead. The original 2021 thesis is still here, unchanged:
                choose it under Assumptions. The conservative and aggressive
                options vary the thesis, not the update.
              </p>
            </section>
            <section>
              <h3>Assumption ranges</h3>
              <p>
                The model samples a truncated normal curve for each range. The
                peak is halfway between lower and upper; their distance sets the
                spread. Minimum and maximum are hard limits. Lower and upper are
                not percentiles. If they are equal, the model uses the full
                minimum-to-maximum width to set the spread. Sliders edit the
                lower point. Advanced exposes every endpoint.
              </p>
            </section>
            <section>
              <h3>Reading uncertainty</h3>
              <p>
                The central line is the mean. P25 to P75 contains the middle 50%
                of simulations. It is not a guaranteed lower and upper bound.
              </p>
            </section>
            <section>
              <h3>Coverage</h3>
              <p>
                Fleet is surviving Tesla vehicle stock. Revenue is modeled Tesla
                platform fees. CO₂ covers USA, Europe and China. Cars displaced,
                pollution and VMT cover the US. GDP coverage follows the
                configured productivity values.
              </p>
            </section>
            <section>
              <h3>Reproducibility</h3>
              <p>
                Simulations run in this browser. Export the configuration from
                Advanced to keep its distributions, horizon, seed and draw
                count. Changes require a new run; changing the measure or
                reporting year does not.
              </p>
            </section>
          </div>
          <footer className="modal-footer">
            <span className="control-note">Monte Carlo · browser worker</span>
            <button className="primary-button" onClick={close}>
              Close
            </button>
          </footer>
        </>
      )}
    </AnimatedDialog>
  );
}

function metricDescription(metric: MetricKey) {
  if (metric === "fleet")
    return "Surviving Tesla vehicle stock. Participation and deployment availability are applied later when calculating network miles.";
  if (metric === "revenue")
    return "Modeled Tesla platform revenue from miles, fares and platform fees. Owner revenue is shown separately below.";
  if (metric === "co2")
    return "Annual avoided CO₂ covers USA, Europe and China. Other regions are not modeled.";
  if (["cars", "pollution", "vmt"].includes(metric))
    return "US measure only. Values describe the selected year under the completed run assumptions.";
  if (metric === "milesPerCar")
    return "Annual operating intensity per participating vehicle. This assumption is time-invariant, so the timeline is flat.";
  return "Mean across simulation draws. Dashed boundaries enclose the middle 50% of outcomes, not a confidence interval or a minimum and maximum.";
}
function RegionalBars({
  result,
  selectedIndex,
  metric,
  runConfig,
}: {
  result: SimulationResult;
  selectedIndex: number;
  metric: MetricKey;
  runConfig: SimulationConfig;
}) {
  const [display, setDisplay] = useState<"amount" | "percentage">("amount");
  const supportsPercentage = metric === "co2" || metric === "gdp";
  const asPercentage = supportsPercentage && display === "percentage";
  const formatter = asPercentage
    ? (value: number) => `${(value * 100).toFixed(2)}%`
    : getMetric(result, metric).formatter;
  const regional = (
    {
      miles: result.regionalMiles,
      fleet: result.regionalFleet,
      revenue: result.regionalRevenue,
      co2: result.regionalCo2Saved,
      hours: result.regionalHoursSaved,
      years: result.regionalYearsSaved,
      gdp: result.regionalExtraGdp,
    } as Record<string, SimulationResult["regionalFleet"]>
  )[metric];
  const displayedRegions = asPercentage
    ? metric === "co2"
      ? result.regionalCo2SavedPercentage
      : result.regionalExtraGdpPercentage
    : regional;
  if (!regional)
    return (
      <p className="chart-definition">
        {["cars", "pollution", "vmt"].includes(metric)
          ? "This output covers the US only. Read its uncertainty in the chart above."
          : "The model returns this measure at the global level. A regional breakdown is not available."}
      </p>
    );
  const colors = ["#8ABEFF", "#77DFC3", "#F2C879", "#C1AAED", "#EDA9BC"];
  const max = Math.max(
    ...REGIONS.map((region) =>
      Math.abs(displayedRegions[region].p75[selectedIndex]),
    ).filter(Number.isFinite),
    0.000001,
  );
  return (
    <>
      {supportsPercentage && (
        <div
          className="regional-display"
          role="group"
          aria-label="Regional value format"
        >
          <button
            type="button"
            aria-pressed={!asPercentage}
            onClick={() => setDisplay("amount")}
          >
            {metric === "co2" ? "Tonnes" : "USD"}
          </button>
          <button
            type="button"
            aria-pressed={asPercentage}
            onClick={() => setDisplay("percentage")}
          >
            {metric === "co2" ? "% of baseline emissions" : "% of regional GDP"}
          </button>
        </div>
      )}
      <div className="regional-bars">
        {REGIONS.map((region, index) => {
          const series = displayedRegions[region];
          const missing =
            ![
              series.average[selectedIndex],
              series.p25[selectedIndex],
              series.p75[selectedIndex],
            ].every(Number.isFinite) ||
            (metric === "co2" &&
              !["USA", "Europe", "China"].includes(region)) ||
            (metric === "gdp" &&
              (runConfig.impact.productivityPerHour[region] === undefined ||
                (asPercentage &&
                  (runConfig.impact.gdpByRegion[region] ?? 0) <= 0)));
          return (
            <div className="regional-row" key={region}>
              <div>
                <span>
                  <i style={{ color: colors[index] }}>●</i> {region}
                </span>
                <strong>
                  {missing
                    ? "Not modeled"
                    : formatter(series.average[selectedIndex])}
                </strong>
              </div>
              {!missing && (
                <>
                  <div className="regional-track">
                    <i
                      style={{
                        width: `${(Math.abs(series.average[selectedIndex]) / max) * 100}%`,
                        background: colors[index],
                      }}
                    />
                  </div>
                  <small>
                    Middle 50% · {formatter(series.p25[selectedIndex])} to{" "}
                    {formatter(series.p75[selectedIndex])}
                  </small>
                </>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function MiniHistogram({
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
  const [min, max] = domain;
  const span = Math.max(max - min, 1);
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
        <span>{formatter(min)}</span>
        <span>{formatter(max)}</span>
      </div>
    </div>
  );
}

function OwnerLedger({ result }: { result: SimulationResult }) {
  const domain: [number, number] = [
    Math.min(...result.ownerRevenue.asia, ...result.ownerRevenue.nonAsia),
    Math.max(...result.ownerRevenue.asia, ...result.ownerRevenue.nonAsia),
  ];
  const nonAsia =
    result.ownerRevenue.nonAsia.reduce((sum, value) => sum + value, 0) /
    Math.max(result.ownerRevenue.nonAsia.length, 1);
  const asia =
    result.ownerRevenue.asia.reduce((sum, value) => sum + value, 0) /
    Math.max(result.ownerRevenue.asia.length, 1);
  return (
    <div className="owner-ledger">
      <div className="owner-histograms">
        <MiniHistogram
          domain={domain}
          label="Non-Asia"
          values={result.ownerRevenue.nonAsia}
          color="#7bc7a4"
        />
        <MiniHistogram
          domain={domain}
          label="Asia"
          values={result.ownerRevenue.asia}
          color="#77a8d7"
        />
      </div>
      <dl className="impact-ledger">
        <div>
          <dt>Mean owner revenue · non-Asia</dt>
          <dd>{formatDollars(nonAsia)}</dd>
        </div>
        <div>
          <dt>Mean owner revenue · Asia</dt>
          <dd>{formatDollars(asia)}</dd>
        </div>
      </dl>
      <p className="catalog-note">
        Annual revenue per participating vehicle, after modeled operating costs
        and platform fees. Independent of the reporting year.
      </p>
    </div>
  );
}

function DataTable({
  result,
  metric,
}: {
  result: SimulationResult;
  metric: MetricKey;
}) {
  const active = getMetric(result, metric);
  if (!active.series) return null;
  const rows = result.years.map((year) => {
    const index = result.years.indexOf(year);
    return {
      year,
      mean: active.series!.average[index],
      p25: active.series!.p25[index],
      p75: active.series!.p75[index],
    };
  });
  return (
    <section className="result-panel data-table-panel">
      <p className="unit">
        {active.unit}
        {metric === "vmt" ? " · raw fractions" : ""}
      </p>
      <div className="table-scroll">
        <table>
          <caption className="sr-only">
            {active.title}, annual mean and quartiles
          </caption>
          <thead>
            <tr>
              <th>Year</th>
              <th>Mean</th>
              <th>P25</th>
              <th>P75</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.year}>
                <th>{row.year}</th>
                <td>
                  {row.mean.toLocaleString("en-US", {
                    maximumFractionDigits: 4,
                  })}
                </td>
                <td>
                  {row.p25.toLocaleString("en-US", {
                    maximumFractionDigits: 4,
                  })}
                </td>
                <td>
                  {row.p75.toLocaleString("en-US", {
                    maximumFractionDigits: 4,
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
