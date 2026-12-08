"use client";

import type { ScenarioPreset } from "../../lib/configuration";
import { formatFarePerMile, formatHours, formatPercent } from "../../lib/format";
import type { GeneralInputKey, SimulationConfig } from "../../lib/types";
import { WorkspaceSelect } from "../workspace-select";
import { AnimatedDisclosure } from "../workspace-ui";
import { SliderField } from "./slider-field";

export function AssumptionsPanel({
  config,
  preset,
  mobileInputs,
  unapplied,
  running,
  hasResult,
  errors,
  status,
  draftChanged,
  onToggleMobile,
  onPreset,
  onUpdate,
  onInfo,
  onAdvanced,
  onRun,
}: {
  config: SimulationConfig;
  preset: ScenarioPreset | "custom";
  mobileInputs: boolean;
  unapplied: boolean;
  running: boolean;
  hasResult: boolean;
  errors: string[];
  status: string;
  draftChanged: boolean;
  onToggleMobile: () => void;
  onPreset: (preset: ScenarioPreset) => void;
  onUpdate: (key: GeneralInputKey, value: number) => void;
  onInfo: () => void;
  onAdvanced: () => void;
  onRun: () => void;
}) {
  const simpleField = (
    key: GeneralInputKey,
    label: string,
    step: number,
    display: (value: number) => string,
  ) => {
    const range = config.generalInputs[key];
    return (
      <SliderField
        label={label}
        value={range.bear}
        min={range.min}
        max={range.bull}
        step={step}
        display={display(range.bear)}
        onChange={(value) => onUpdate(key, value)}
      />
    );
  };
  return (
    <>
      <button
        type="button"
        className="mobile-input-toggle secondary-button"
        aria-expanded={mobileInputs}
        aria-controls="assumptions"
        onClick={() => onToggleMobile()}
      >
        Assumptions <span aria-hidden="true">{mobileInputs ? "−" : "+"}</span>
      </button>
      <aside
        className={`controls-panel ${mobileInputs ? "mobile-open" : ""}`}
        id="assumptions"
        aria-label="Model assumptions"
      >
        <div className="controls-heading">
          <h2>Assumptions</h2>
          <button
            type="button"
            className="text-button reset-button"
            onClick={() => onPreset("base")}
          >
            Reset
          </button>
        </div>
        <div className="preset-select">
          <WorkspaceSelect
            label="Starting point"
            value={preset}
            options={[
              { value: "base", label: "Thesis reference" },
              { value: "conservative", label: "Conservative" },
              { value: "aggressive", label: "Aggressive" },
              {
                value: "custom",
                label: "Custom assumptions",
                disabled: true,
              },
            ]}
            onChange={(value) => onPreset(value as ScenarioPreset)}
          />
        </div>
        <div className="simple-fields">
          <p className="sr-only" id="lower-assumption-help">
            Edits the lower assumption of a sampled range. Advanced
            assumptions contains the minimum, upper and maximum values.
          </p>
          {simpleField(
            "Network Participation",
            "Participation",
            0.01,
            formatPercent,
          )}
          {simpleField(
            "Hours/day",
            "Hours per day",
            0.5,
            formatHours,
          )}
          {simpleField(
            "Price/Mile",
            "Non-Asia fare",
            0.05,
            formatFarePerMile,
          )}
        </div>
        <AnimatedDisclosure
          className="more-inputs"
          summary="More operating inputs"
        >
          <div className="disclosure-content">
            {simpleField("% ocupacy", "Occupancy", 0.01, formatPercent)}
            {simpleField("Platform fee", "Platform fee", 0.01, formatPercent)}
            <p className="control-note">
              <button
                className="inline-button"
                onClick={() => onInfo()}
              >
                About ranges
              </button>
            </p>
          </div>
        </AnimatedDisclosure>
        <button
          className="secondary-button advanced-trigger"
          onClick={onAdvanced}
        >
          Advanced assumptions <span aria-hidden="true">↗</span>
        </button>
        {unapplied && (
          <button
            className="text-button unapplied-note"
            onClick={onAdvanced}
          >
            Unapplied editor changes
          </button>
        )}
        <div className="run-area">
          <button
            type="button"
            className="run-button primary-button"
            onClick={onRun}
            disabled={running || errors.length > 0}
          >
            {running ? "Running…" : "Run simulation"}
            <span aria-hidden="true">↗</span>
          </button>
          <p className="run-shape">
            2022–{config.yearsToSimulate} ·{" "}
            {config.numSimulations.toLocaleString()} draws
          </p>
          <div className="run-status" aria-live="polite">
            {(!running || hasResult) &&
            status &&
            !status.startsWith("Completed") ? (
              <p className="status-copy">{status}</p>
            ) : draftChanged ? (
              <p className="stale-note">Inputs changed. Run to update.</p>
            ) : !running && status ? (
              <p
                key={status}
                className={
                  status.startsWith("Completed") ? "sr-only" : "status-copy"
                }
              >
                {status}
              </p>
            ) : null}
          </div>
          {errors.length > 0 && (
            <p className="validation" role="alert">
              {errors.join(" ")}
            </p>
          )}
        </div>
      </aside>
    </>
  );
}
