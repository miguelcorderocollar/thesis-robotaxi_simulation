"use client";

import { useEffect, useState } from "react";
import { LoadingCar } from "../loading-car";

/** Runs shorter than this never show the loading car. */
export const LOADING_VISUAL_DELAY_MS = 300;

export function LoadingPanel({
  status,
  draws,
  onCancel,
  compact,
  delayVisual = false,
}: {
  status: string;
  draws: number;
  onCancel: () => void;
  /** Always show the compact inline status (reruns beside a kept result). */
  compact: boolean;
  /** Start compact and switch to the full car panel if the run is slow. */
  delayVisual?: boolean;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);
  const inline = compact || (delayVisual && !slow);
  useEffect(() => {
    if (!delayVisual) return;
    const timer = window.setTimeout(
      () => setSlow(true),
      LOADING_VISUAL_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [delayVisual]);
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
      className={`loading-panel ${inline ? "compact" : ""}`}
      aria-label="Simulation progress"
    >
      {!inline && (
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
        {!inline && (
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
