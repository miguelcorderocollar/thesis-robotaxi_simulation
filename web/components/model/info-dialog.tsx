"use client";

import { AnimatedDialog } from "../workspace-ui";

export function InfoDialog({ onClose }: { onClose: () => void }) {
  return (
    <AnimatedDialog
      title="About this project"
      className="info-modal"
      onDismiss={onClose}
    >
      {(close) => (
        <>
          <div className="info-content">
            <section>
              <h3>From Python to the web</h3>
              <p>
                This is an interactive visualization of Miguel Cordero Collar’s
                master’s thesis on a possible Tesla Robotaxi network. The
                original thesis used a Python model. We brought it to the web so
                anyone can explore its assumptions and results without setting
                up Python or running a notebook.
              </p>
              <p>
                The web version runs the simulation in your browser. You can
                change the inputs, compare outcomes and inspect the uncertainty.
                The original Python notebook and source data are in the
                repository.
              </p>
              <div className="info-resource-links">
                <a
                  className="secondary-button"
                  href="https://miguelcorderocollar.com/documents/Tesla%20Robotaxi%20-%20Master%20Thesis.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Read the thesis <span aria-hidden="true">↗</span>
                </a>
                <a
                  className="secondary-button"
                  href="https://github.com/miguelcorderocollar/thesis-robotaxi_simulation"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View on GitHub <span aria-hidden="true">↗</span>
                </a>
              </div>
            </section>
            <section>
              <h3>Thesis reference</h3>
              <p>
                The original thesis assumptions and regional deployment windows
                are historical inputs. They are not an updated forecast.
              </p>
            </section>
            <section>
              <h3>Assumption ranges</h3>
              <p>
                The model samples a truncated normal curve for each range. The
                peak is halfway between lower and upper; their distance sets the
                spread. Minimum and maximum are hard limits. Lower and upper are
                not percentiles. If they are equal, the model uses the full
                minimum-to-maximum width to set the spread. Sliders edit the
                lower point. Advanced exposes every endpoint.
              </p>
            </section>
            <section>
              <h3>Reading uncertainty</h3>
              <p>
                The central line is the mean. P25 to P75 contains the middle 50%
                of simulations. It is not a guaranteed lower and upper bound.
              </p>
            </section>
            <section>
              <h3>Coverage</h3>
              <p>
                Fleet is surviving Tesla vehicle stock. Revenue is modeled Tesla
                platform fees. CO₂ covers USA, Europe and China. Cars displaced,
                pollution and VMT cover the US. GDP coverage follows the
                configured productivity values.
              </p>
            </section>
            <section>
              <h3>Reproducibility</h3>
              <p>
                Simulations run in this browser. Export the configuration from
                Advanced to keep its distributions, horizon, seed and draw
                count. Changes require a new run; changing the measure or
                reporting year does not.
              </p>
            </section>
          </div>
          <footer className="modal-footer">
            <span className="control-note">Monte Carlo · browser worker</span>
            <button className="primary-button" onClick={close}>
              Close
            </button>
          </footer>
        </>
      )}
    </AnimatedDialog>
  );
}
