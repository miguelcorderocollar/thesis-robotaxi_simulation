"use client";

import type { ReactNode } from "react";
import { REGIONS } from "../../lib/data";
import type { SimulationConfig, SimulationResult } from "../../lib/types";
import { WorkspaceSelect } from "../workspace-select";
import { getMetric, metricItems, type MetricKey } from "./metrics";

export function metricCoverage(
  metric: MetricKey,
  runConfig: SimulationConfig,
): string {
  if (["cars", "pollution", "vmt"].includes(metric)) return "United States";
  if (metric === "co2") return "USA · Europe · China";
  if (metric === "gdp")
    return REGIONS.filter(
      (region) => runConfig.impact.productivityPerHour[region] !== undefined,
    ).join(" · ");
  return "All regions";
}

/** One row above the result card: measure, unit, region scope and year. */
export function ResultHeader({
  activeMetric,
  onMetric,
  result,
  runConfig,
  selectedYear,
  stale,
  children,
}: {
  activeMetric: MetricKey;
  onMetric: (metric: MetricKey) => void;
  result: SimulationResult | null;
  runConfig: SimulationConfig | null;
  selectedYear: number;
  stale: boolean;
  children?: ReactNode;
}) {
  const active = result ? getMetric(result, activeMetric) : null;
  return (
    <div className="result-header">
      <div className="metric-select">
        <WorkspaceSelect
          label="Measure"
          value={activeMetric}
          options={metricItems.map((item) => ({
            value: item.key,
            label: item.label,
            group: item.category,
          }))}
          onChange={(value) => onMetric(value as MetricKey)}
        />
      </div>
      {active && runConfig && (
        <p className="result-context">
          <span>{active.unit}</span>
          <span>{metricCoverage(activeMetric, runConfig)}</span>
          {activeMetric !== "milesPerCar" && <span>{selectedYear}</span>}
          {stale && <span className="stale-note">Previous run</span>}
        </p>
      )}
      {children}
    </div>
  );
}
