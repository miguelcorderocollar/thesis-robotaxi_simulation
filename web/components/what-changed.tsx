"use client";

import { THESIS_CONFIG, UPDATED_CONFIG } from "../lib/data";
import { KEPT_FROM_THESIS, PREDICTION_CHANGES } from "../lib/updated-prediction";
import { AnimatedDialog } from "./workspace-ui";

/** Every number that differs from the thesis, why, and where it comes from. */
export function WhatChanged({ onClose }: { onClose: () => void }) {
  return (
    <AnimatedDialog
      title="What changed since 2021"
      className="info-modal"
      onDismiss={onClose}
    >
      {() => (
        <div className="info-content">
          <p className="changes-intro">
            A range shows its lowest and highest value, with the most likely
            stretch in brackets. A fact comes from a published figure. A
            judgement is our estimate, based on the sources listed.
          </p>
          <ul className="changes-list">
            {PREDICTION_CHANGES.map((change) => (
              <li key={change.label}>
                <div className="changes-heading">
                  <h3>{change.label}</h3>
                  <span>{change.basis === "fact" ? "Fact" : "Judgement"}</span>
                </div>
                <dl>
                  <div>
                    <dt>2021</dt>
                    <dd>{change.read(THESIS_CONFIG)}</dd>
                  </div>
                  <div className="changes-now">
                    <dt>Now</dt>
                    <dd>{change.read(UPDATED_CONFIG)}</dd>
                  </div>
                </dl>
                <p>{change.why}</p>
                <p className="changes-sources">
                  {change.sources.map((source) => (
                    <a
                      key={source.url}
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {source.name} <span aria-hidden="true">↗</span>
                    </a>
                  ))}
                </p>
              </li>
            ))}
          </ul>
          <section>
            <h3>Kept from the thesis</h3>
            <p>{KEPT_FROM_THESIS}</p>
          </section>
        </div>
      )}
    </AnimatedDialog>
  );
}
