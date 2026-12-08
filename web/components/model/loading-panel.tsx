"use client";

import { useEffect, useState } from "react";
import { LoadingCar } from "../loading-car";

export function LoadingPanel({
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
