import { formatDollars } from "../../lib/format";
import type { SimulationResult } from "../../lib/types";
import { MiniHistogram } from "./mini-histogram";

export function OwnerLedger({ result }: { result: SimulationResult }) {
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
