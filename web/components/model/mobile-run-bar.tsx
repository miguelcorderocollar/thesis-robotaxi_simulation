"use client";

/**
 * Sticky Run bar for narrow screens, where the Assumptions panel (and its Run
 * button) is collapsed by default. Hidden by CSS above 720px.
 */
export function MobileRunBar({
  running,
  errors,
  status,
  draftChanged,
  hasResult,
  runShape,
  onRun,
}: {
  running: boolean;
  errors: string[];
  status: string;
  draftChanged: boolean;
  hasResult: boolean;
  runShape: string;
  onRun: () => void;
}) {
  const message = errors.length
    ? errors[0]
    : running
      ? status || "Running"
      : draftChanged
        ? "Inputs changed — results use the previous run"
        : status && !status.startsWith("Completed")
          ? status
          : hasResult
            ? `Results are current · ${runShape}`
            : runShape;
  const attention = errors.length > 0 || (draftChanged && !running);
  return (
    <div className="mobile-run-bar">
      <p
        className="mobile-run-status"
        data-attention={attention || undefined}
        aria-live="polite"
      >
        {message}
      </p>
      <button
        type="button"
        className="primary-button mobile-run-button"
        onClick={onRun}
        disabled={running || errors.length > 0}
      >
        {running ? "Running…" : "Run simulation"}
      </button>
    </div>
  );
}
