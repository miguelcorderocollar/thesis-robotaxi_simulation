"use client";

import { useEffect, useState } from "react";

export function ConfigurationExport({
  json,
  onSelect,
}: {
  json: string;
  onSelect: () => void;
}) {
  const [url, setUrl] = useState<string>();
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    const objectUrl = URL.createObjectURL(
      new Blob([json], { type: "application/json;charset=utf-8" }),
    );
    setUrl(objectUrl);
    setFeedback("");
    // Let a pending download finish even if the editor is closed immediately.
    return () => {
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    };
  }, [json]);
  return (
    <div className="export-actions">
      <div className="export-buttons">
        <a
          className="secondary-button"
          href={url}
          download="robotaxi-assumptions.json"
          aria-disabled={!url}
        >
          Download JSON <span aria-hidden="true">↗</span>
        </a>
        <button
          type="button"
          className="secondary-button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(json);
              setFeedback("Copied to clipboard.");
            } catch {
              onSelect();
              setFeedback("JSON selected. Press Ctrl+C to copy.");
            }
          }}
        >
          Copy JSON
        </button>
      </div>
      <span className="control-note" role="status">
        {feedback}
      </span>
    </div>
  );
}
