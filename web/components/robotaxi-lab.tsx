"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { InputDashboard } from "./input-dashboard";
import { AdvancedEditor } from "./model/advanced-editor";
import { AppTopbar } from "./model/app-topbar";
import { AssumptionsPanel } from "./model/assumptions-panel";
import { InfoDialog } from "./model/info-dialog";
import { LoadingPanel } from "./model/loading-panel";
import { MobileRunBar } from "./model/mobile-run-bar";
import { yearIndex, type MetricKey } from "./model/metrics";
import { ResultHeader } from "./model/result-header";
import { ResultsDashboard } from "./model/results-dashboard";
import { cloneConfig } from "../lib/clone-config";
import {
  createScenario,
  parseConfiguration,
  updateLowerAssumption,
  type ScenarioPreset,
} from "../lib/configuration";
import { DEFAULT_CONFIG } from "../lib/data";
import { formatSeconds } from "../lib/format";
import { validateConfig } from "../lib/simulation";
import type {
  GeneralInputKey,
  SimulationConfig,
  SimulationResult,
  WorkerMessage,
} from "../lib/types";

export function RobotaxiLab() {
  const [config, setConfig] = useState<SimulationConfig>(() =>
    cloneConfig(DEFAULT_CONFIG),
  );
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [lastRunConfig, setLastRunConfig] = useState<SimulationConfig | null>(
    null,
  );
  const [targetYear, setTargetYear] = useState(2030);
  const [status, setStatus] = useState("");
  const [running, setRunning] = useState(false);
  const [canvasView, setCanvasView] = useState<"inputs" | "results">(
    "results",
  );
  // True until the first-load reference run has been started.
  const [booting, setBooting] = useState(true);
  const [activeMetric, setActiveMetric] = useState<MetricKey>("miles");
  const [mobileInputs, setMobileInputs] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [configJson, setConfigJson] = useState(() =>
    JSON.stringify(DEFAULT_CONFIG, null, 2),
  );
  const [jsonError, setJsonError] = useState("");
  const [runNumber, setRunNumber] = useState(0);
  const [activeDraws, setActiveDraws] = useState(DEFAULT_CONFIG.numSimulations);
  const advancedBaseline = useRef(JSON.stringify(DEFAULT_CONFIG));
  const workerRef = useRef<Worker | null>(null);
  const autoRunRef = useRef(false);
  const errors = useMemo(() => validateConfig(config), [config]);
  const selectedYear = result?.years.includes(targetYear)
    ? targetYear
    : (result?.years.at(-1) ?? 2030);
  const selectedIndex = result ? yearIndex(result, selectedYear) : 0;
  const configSignature = JSON.stringify(config);
  const draftChanged = Boolean(
    lastRunConfig && configSignature !== JSON.stringify(lastRunConfig),
  );
  const preset =
    (["base", "conservative", "aggressive"] as const).find(
      (key) => configSignature === JSON.stringify(createScenario(key)),
    ) ?? "custom";
  const unapplied =
    advancedBaseline.current === configSignature &&
    configJson !== JSON.stringify(config, null, 2);
  useEffect(
    () => () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    },
    [],
  );
  // A failed first-load run falls back to the Inputs view.
  const failRun = (message: string) => {
    setRunning(false);
    setStatus(message);
    if (autoRunRef.current) {
      autoRunRef.current = false;
      setCanvasView("inputs");
    }
  };
  const startRun = (auto: boolean) => {
    if (errors.length || running) return;
    autoRunRef.current = auto;
    const snapshot = cloneConfig(config);
    workerRef.current?.terminate();
    let worker: Worker;
    try {
      worker = new Worker(
        new URL("../lib/simulation.worker.ts", import.meta.url),
      );
    } catch {
      failRun("Run failed. Try again.");
      return;
    }
    workerRef.current = worker;
    setMobileInputs(false);
    setRunning(true);
    setCanvasView("results");
    setActiveDraws(snapshot.numSimulations);
    setStatus("Preparing model");
    worker.onmessage = (event: MessageEvent<WorkerMessage>) => {
      if (workerRef.current !== worker) return;
      const message = event.data;
      if (message.type === "progress") setStatus(message.label);
      else if (message.type === "success") {
        setResult(message.result);
        setLastRunConfig(snapshot);
        setRunNumber((value) => value + 1);
        autoRunRef.current = false;
        setRunning(false);
        setStatus(
          `Completed in ${formatSeconds(message.result.runtimeMs)}`,
        );
        workerRef.current = null;
        worker.terminate();
      } else {
        failRun(message.message);
        workerRef.current = null;
        worker.terminate();
      }
    };
    worker.onerror = () => {
      if (workerRef.current !== worker) return;
      failRun("Run failed. Try again.");
      workerRef.current = null;
      worker.terminate();
    };
    worker.postMessage({ config: snapshot });
  };
  const run = () => startRun(false);
  useEffect(() => {
    // Open on Results: run the thesis reference configuration once on load.
    startRun(true);
    setBooting(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const cancel = () => {
    autoRunRef.current = false;
    workerRef.current?.terminate();
    workerRef.current = null;
    setRunning(false);
    setStatus("Run cancelled.");
  };
  const openAdvanced = () => {
    if (advancedBaseline.current !== configSignature) {
      setConfigJson(JSON.stringify(config, null, 2));
      setJsonError("");
      advancedBaseline.current = configSignature;
    }
    setAdvancedOpen(true);
  };
  const applyJson = () => {
    try {
      const next = parseConfiguration(configJson);
      setConfig(next);
      setConfigJson(JSON.stringify(next, null, 2));
      advancedBaseline.current = JSON.stringify(next);
      setJsonError("");
      if (!running) setStatus("");
      return true;
    } catch (error) {
      setJsonError(
        error instanceof Error ? error.message : "Invalid configuration.",
      );
      return false;
    }
  };
  const update = (key: GeneralInputKey, value: number) => {
    setConfig((current) => updateLowerAssumption(current, key, value));
    if (!running) setStatus("");
  };
  const choosePreset = (key: ScenarioPreset) => {
    const next = createScenario(key);
    setConfig(next);
    setConfigJson(JSON.stringify(next, null, 2));
    advancedBaseline.current = JSON.stringify(next);
    setJsonError("");
    if (!running) setStatus("");
  };
  return (
    <div
      className="app-shell"
      onPointerDownCapture={() => {
        document.documentElement.dataset.input = "pointer";
      }}
      onKeyDownCapture={() => {
        document.documentElement.dataset.input = "keyboard";
      }}
    >
      <AppTopbar onInfo={() => setInfoOpen(true)} />
      <div className="app-grid" id="top">
        <AssumptionsPanel
          config={config}
          preset={preset}
          mobileInputs={mobileInputs}
          unapplied={unapplied}
          running={running}
          hasResult={Boolean(result)}
          errors={errors}
          status={status}
          draftChanged={draftChanged}
          onToggleMobile={() => setMobileInputs(!mobileInputs)}
          onPreset={choosePreset}
          onUpdate={update}
          onInfo={() => setInfoOpen(true)}
          onAdvanced={openAdvanced}
          onRun={run}
        />
        <main
          className="results-canvas"
          id="results"
          aria-label="Model workspace"
        >
          <h1 className="sr-only">Simulation workspace</h1>
          <div className="canvas-top">
            <div
              className="canvas-view-switch"
              role="group"
              aria-label="Workspace view"
            >
              <button
                type="button"
                aria-pressed={canvasView === "inputs"}
                onClick={() => setCanvasView("inputs")}
              >
                Inputs
              </button>
              <button
                type="button"
                aria-pressed={canvasView === "results"}
                onClick={() => setCanvasView("results")}
              >
                Results
              </button>
            </div>
            {running && result && canvasView === "results" && (
              <LoadingPanel
                status={status}
                draws={activeDraws}
                onCancel={cancel}
                compact
              />
            )}
          </div>
          {canvasView === "inputs" ? (
            <InputDashboard
              config={config}
              stale={draftChanged}
              hasResult={Boolean(result)}
              onAdvanced={openAdvanced}
            />
          ) : (
            <>
              <ResultHeader
                activeMetric={activeMetric}
                onMetric={setActiveMetric}
                result={result}
                runConfig={lastRunConfig}
                selectedYear={selectedYear}
                stale={draftChanged}
              />
              {running && !result && (
                <LoadingPanel
                  status={status}
                  draws={activeDraws}
                  onCancel={cancel}
                  compact={false}
                  delayVisual
                />
              )}
              {result ? (
                <div
                  className="completed-result"
                  key={runNumber}
                  aria-busy={running}
                >
                  <ResultsDashboard
                    result={result}
                    activeMetric={activeMetric}
                    selectedIndex={selectedIndex}
                    selectedYear={selectedYear}
                    onPin={(index) => setTargetYear(result.years[index])}
                    onYear={setTargetYear}
                    runConfig={lastRunConfig!}
                    onAdvanced={openAdvanced}
                  />
                  <footer className="app-footer">
                    <span>
                      {result.sampleSize.toLocaleString()} draws · seed{" "}
                      {result.seed}
                    </span>
                    <span>
                      {formatSeconds(result.runtimeMs)} ·{" "}
                      {draftChanged ? "Previous run" : "Completed run"}
                    </span>
                  </footer>
                </div>
              ) : !running && !booting ? (
                <section className="empty-state" aria-label="No simulation yet">
                  <div className="empty-chart" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={run}
                    disabled={errors.length > 0}
                  >
                    Run {preset === "base" ? "thesis reference" : "simulation"}{" "}
                    <span aria-hidden="true">↗</span>
                  </button>
                </section>
              ) : null}
            </>
          )}
        </main>
      </div>
      <MobileRunBar
        running={running}
        errors={errors}
        status={status}
        draftChanged={draftChanged}
        hasResult={Boolean(result)}
        runShape={`2022–${config.yearsToSimulate} · ${config.numSimulations.toLocaleString()} draws`}
        onRun={run}
      />
      {advancedOpen && (
        <AdvancedEditor
          configJson={configJson}
          setConfigJson={(value) => {
            setConfigJson(value);
            setJsonError("");
          }}
          jsonError={jsonError}
          onApply={applyJson}
          onClose={() => setAdvancedOpen(false)}
        />
      )}
      {infoOpen && <InfoDialog onClose={() => setInfoOpen(false)} />}
    </div>
  );
}
