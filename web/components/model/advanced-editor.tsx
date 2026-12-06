"use client";

import { useRef, useState } from "react";
import { ConfigurationExport } from "../configuration-export";
import { WorkspaceSelect } from "../workspace-select";
import { AnimatedDialog, NumberField } from "../workspace-ui";

const EDITOR_SECTIONS: Record<string, string> = {
  generalInputs: "Operating ranges",
  growthByYear: "Annual growth",
  regionalDistribution: "Regional production",
  deploymentDates: "Deployment dates",
  impact: "Environment & productivity",
  vmt: "US vehicle miles",
  run: "Run settings",
  json: "Import / export",
};
const FIELD_LABELS: Record<string, string> = {
  bear: "Lower",
  bull: "Upper",
  min: "Minimum",
  max: "Maximum",
  "Price/Mile": "Non-Asia fare · USD / mile",
  "Price/Mile Asia": "Asia fare · USD / mile",
  "Costs/Mile": "Operating cost · USD / mile",
  "Hours/day": "Hours per day",
  "Days/week": "Operating days per week",
  "Miles/hour": "Average speed · miles / hour",
  "% ocupacy": "Occupancy · %",
  "Network Participation": "Participation · %",
  "Platform fee": "Platform fee · %",
  "Car Lifespan": "Vehicle lifespan · years",
  co2PerMile: "Emissions · g CO₂ / mile",
  co2Produced: "Baseline emissions · tonnes CO₂ / year",
  productivityPerHour: "Productivity · USD / hour",
  gdpByRegion: "Regional GDP · USD / year",
  yearsToSimulate: "End year",
  numSimulations: "Monte Carlo draws",
  seed: "Random seed",
  enabled: "Enable US VMT",
  arimaOrder: "ARIMA order",
  alaCostPerGallon: "Pollution cost · USD / gallon",
  usaMpg: "US fuel economy · miles / gallon",
  carsUsa: "US vehicle stock",
  avgMilesCar: "US miles per car / year",
  hoursInYear: "Hours per year",
  ice: "ICE",
  ev: "EV",
};
function fieldLabel(key: string) {
  return FIELD_LABELS[key] ?? key.replace(/([a-z])([A-Z])/g, "$1 $2");
}

export function AdvancedEditor({
  configJson,
  setConfigJson,
  jsonError,
  onApply,
  onClose,
}: {
  configJson: string;
  setConfigJson: (value: string) => void;
  jsonError: string;
  onApply: () => boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState("generalInputs");
  const [fileError, setFileError] = useState("");
  const content = useRef<HTMLDivElement>(null);
  const jsonInput = useRef<HTMLTextAreaElement>(null);
  let draft: Record<string, unknown> | null = null;
  try {
    const parsed: unknown = JSON.parse(configJson);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
      draft = parsed as Record<string, unknown>;
  } catch {
    /* Keep invalid JSON editable. */
  }
  const change = (path: string[], value: unknown) => {
    if (!draft) return;
    const next = structuredClone(draft);
    let target = next;
    for (const key of path.slice(0, -1))
      target = target[key] as Record<string, unknown>;
    target[path.at(-1)!] = value;
    setConfigJson(JSON.stringify(next, null, 2));
  };
  const selectTab = (key: string) => {
    setTab(key);
    if (content.current) content.current.scrollTop = 0;
  };
  const fields = (value: unknown, path: string[]): React.ReactNode => {
    if (value && typeof value === "object") {
      const range = "min" in value && "max" in value;
      return (
        <div className={range ? "range-fields" : "nested-fields"}>
          {Object.entries(value).map(([key, child]) => {
            const id = `field-${encodeURIComponent(path.concat(key).join("-"))}`;
            const nested = child !== null && typeof child === "object";
            const label =
              path[0] === "deploymentDates"
                ? ((
                    {
                      min: "Earliest",
                      bear: "Lower estimate",
                      bull: "Upper estimate",
                      max: "Latest",
                    } as Record<string, string>
                  )[key] ?? fieldLabel(key))
                : fieldLabel(key);
            return nested ? (
              <fieldset className="advanced-group" key={key}>
                <legend>{label}</legend>
                {fields(child, [...path, key])}
              </fieldset>
            ) : (
              <div className="advanced-field" key={key}>
                <label htmlFor={id}>{label}</label>
                {fields(child, [...path, key])}
              </div>
            );
          })}
        </div>
      );
    }
    const id = `field-${encodeURIComponent(path.join("-"))}`;
    if (path[0] === "deploymentDates" && typeof value === "string") {
      const [day, month, year] = value.split("/");
      return (
        <input
          id={id}
          type="date"
          value={
            year && month && day
              ? `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`
              : ""
          }
          onChange={(event) => {
            const [y, m, d] = event.target.value.split("-");
            change(path, y && m && d ? `${d}/${m}/${y}` : "");
          }}
        />
      );
    }
    if (typeof value === "boolean")
      return (
        <input
          id={id}
          type="checkbox"
          checked={value}
          onChange={(event) => change(path, event.target.checked)}
        />
      );
    if (typeof value === "number" || value === null) {
      const percent =
        path[0] === "growthByYear" ||
        path[0] === "regionalDistribution" ||
        (path[0] === "generalInputs" &&
          ["Network Participation", "Platform fee", "% ocupacy"].includes(
            path[1],
          ));
      const scale = percent ? 100 : 1;
      const displayed =
        value === null
          ? NaN
          : percent
            ? Number((value * scale).toPrecision(12))
            : value;
      const decimals = String(displayed).split(".")[1]?.length ?? 0;
      const step = Math.min(
        percent ? 0.1 : Math.abs(displayed) < 1 ? 0.01 : 1,
        10 ** -Math.min(decimals, 6),
      );
      return (
        <NumberField
          id={id}
          hideLabel
          label={path.slice(1).map(fieldLabel).join(" · ")}
          value={displayed}
          step={step}
          unit={percent ? "%" : undefined}
          onChange={(next) =>
            change(path, Number.isFinite(next) ? next / scale : null)
          }
        />
      );
    }
    return (
      <input
        id={id}
        type="text"
        value={String(value ?? "")}
        onChange={(event) => change(path, event.target.value)}
      />
    );
  };
  const note =
    tab === "generalInputs"
      ? "Minimum ≤ lower ≤ upper ≤ maximum."
      : tab === "growthByYear"
        ? "Annual vehicle production growth, shown as percentages."
        : tab === "regionalDistribution"
          ? "Regional production shares. Each draw is normalized to 100%."
          : tab === "deploymentDates"
            ? "Regional deployment windows, earliest to latest."
            : tab === "run"
              ? "The seed makes runs reproducible."
              : tab === "json"
                ? "Import a JSON configuration or edit it below."
                : "";
  return (
    <AnimatedDialog
      title="Advanced assumptions"
      className="advanced-modal"
      onDismiss={onClose}
    >
      {(close) => (
        <>
          <div className="editor-layout">
            <nav className="editor-nav" aria-label="Assumption sections">
              {Object.entries(EDITOR_SECTIONS).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-current={tab === key ? "page" : undefined}
                  onClick={() => selectTab(key)}
                >
                  {label}
                </button>
              ))}
            </nav>
            <div className="editor-mobile-nav">
              <WorkspaceSelect
                label="Assumption section"
                value={tab}
                options={Object.entries(EDITOR_SECTIONS).map(
                  ([value, label]) => ({ value, label }),
                )}
                onChange={selectTab}
              />
            </div>
            <div className="editor-content" ref={content}>
              <h3>{EDITOR_SECTIONS[tab]}</h3>
              {note && <p className="control-note">{note}</p>}
              {tab === "json" ? (
                <>
                  <div className="import-export">
                    <label className="import-label">
                      Import JSON
                      <input
                        type="file"
                        accept=".json,application/json"
                        onChange={async (event) => {
                          const file = event.target.files?.[0];
                          if (!file) return;
                          try {
                            setConfigJson(await file.text());
                            setFileError("");
                          } catch {
                            setFileError(
                              "Could not read that file. Try again.",
                            );
                          }
                        }}
                      />
                    </label>
                    <ConfigurationExport
                      json={configJson}
                      onSelect={() => {
                        jsonInput.current?.focus();
                        jsonInput.current?.select();
                      }}
                    />
                  </div>
                  <label className="sr-only" htmlFor="config-json">
                    Simulation configuration JSON
                  </label>
                  <textarea
                    ref={jsonInput}
                    id="config-json"
                    value={configJson}
                    onChange={(event) => setConfigJson(event.target.value)}
                    spellCheck={false}
                  />
                </>
              ) : draft ? (
                tab === "run" ? (
                  <div className="run-settings">
                    <NumberField
                      label="End year"
                      controls
                      min={2022}
                      max={2050}
                      value={
                        draft.yearsToSimulate === null
                          ? NaN
                          : Number(draft.yearsToSimulate)
                      }
                      onChange={(value) =>
                        change(
                          ["yearsToSimulate"],
                          Number.isFinite(value) ? value : null,
                        )
                      }
                    />
                    <NumberField
                      label="Monte Carlo draws"
                      controls
                      min={50}
                      max={5000}
                      step={50}
                      value={
                        draft.numSimulations === null
                          ? NaN
                          : Number(draft.numSimulations)
                      }
                      onChange={(value) =>
                        change(
                          ["numSimulations"],
                          Number.isFinite(value) ? value : null,
                        )
                      }
                    />
                    <NumberField
                      label="Random seed"
                      min={0}
                      max={4294967295}
                      value={draft.seed === null ? NaN : Number(draft.seed)}
                      onChange={(value) =>
                        change(["seed"], Number.isFinite(value) ? value : null)
                      }
                    />
                  </div>
                ) : (
                  fields(draft[tab], [tab])
                )
              ) : (
                <p role="alert">
                  Invalid JSON. Open Import / export to correct it.
                </p>
              )}
            </div>
          </div>
          <footer className="modal-footer">
            <span
              className={jsonError || fileError ? "validation" : "control-note"}
              role={jsonError || fileError ? "alert" : undefined}
            >
              {jsonError || fileError || ""}
            </span>
            <button
              type="button"
              className="primary-button"
              onClick={() => {
                if (onApply()) close();
              }}
            >
              Apply changes
            </button>
          </footer>
        </>
      )}
    </AnimatedDialog>
  );
}
