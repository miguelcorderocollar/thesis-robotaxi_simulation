export function ResultSummary({
  mean,
  low,
  high,
  period,
}: {
  mean: string;
  low: string;
  high: string;
  period: string | number;
}) {
  return (
    <>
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
