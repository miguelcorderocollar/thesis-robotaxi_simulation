"use client";

import { REGIONS } from "../../lib/data";
import { formatOneDecimal } from "../../lib/format";
import type { SimulationConfig, SimulationResult } from "../../lib/types";
import { AnimatedDisclosure } from "../workspace-ui";
import { DataTable } from "./data-table";
import { getMetric, metricDescription, type MetricKey } from "./metrics";
import { MiniHistogram } from "./mini-histogram";
import { OwnerLedger } from "./owner-ledger";
import { RegionalBars } from "./regional-bars";
import { ResultSummary } from "./result-summary";
import { ScenarioChart } from "./scenario-chart";

export function ResultsDashboard({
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
            <ResultSummary
              unit={active.unit}
              coverage={coverage}
              stale={stale}
              mean={active.formatter(series.average[selectedIndex])}
              low={active.formatter(series.p25[selectedIndex])}
              high={active.formatter(series.p75[selectedIndex])}
              period={
                activeMetric === "milesPerCar" ? "per year" : selectedYear
              }
            />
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
                  formatter={formatOneDecimal}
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
