export function ResultSummary({
  unit,
  coverage,
  stale,
  mean,
  low,
  high,
  period,
}: {
  unit: string;
  coverage: string;
  stale: boolean;
  mean: string;
  low: string;
  high: string;
  period: string | number;
}) {
  return (
    <>
      <div className="metric-context">
        <span>{unit}</span>
        <span>
          {coverage}
          {stale && <span className="stale-note"> · Previous run</span>}
        </span>
      </div>
      <div className="result-summary">
        <div>
          <strong className="focal-value">{mean}</strong>
          <span className="summary-label">
            Mean ·{" "}
            {period}
          </span>
        </div>
        <div className="interval-value">
          <strong>
            {low} –{" "}
            {high}
          </strong>
          <span className="summary-label">Middle 50%</span>
        </div>
      </div>
    </>
  );
}
