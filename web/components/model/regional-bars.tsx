"use client";

import { useState } from "react";
import { formatPercentPrecise } from "../../lib/format";
import { REGIONS } from "../../lib/data";
import type { SimulationConfig, SimulationResult } from "../../lib/types";
import { getMetric, type MetricKey } from "./metrics";

export function RegionalBars({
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
    ? formatPercentPrecise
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
            <div
              className={`regional-row ${missing ? "missing" : ""}`}
              key={region}
            >
              <span className="regional-name">
                <i style={{ color: colors[index] }} aria-hidden="true">
                  ●
                </i>{" "}
                {region}
              </span>
              {missing ? (
                <strong className="regional-missing">Not modeled</strong>
              ) : (
                <>
                  <div className="regional-track" aria-hidden="true">
                    <i
                      style={{
                        width: `${(Math.abs(series.average[selectedIndex]) / max) * 100}%`,
                        background: colors[index],
                      }}
                    />
                  </div>
                  <strong>{formatter(series.average[selectedIndex])}</strong>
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
