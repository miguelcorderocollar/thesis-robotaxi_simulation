import { formatTableNumber } from "../../lib/format";
import type { SimulationResult } from "../../lib/types";
import { getMetric, type MetricKey } from "./metrics";

export function DataTable({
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
                  {formatTableNumber(row.mean)}
                </td>
                <td>
                  {formatTableNumber(row.p25)}
                </td>
                <td>
                  {formatTableNumber(row.p75)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
