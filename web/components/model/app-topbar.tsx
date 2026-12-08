"use client";

export function AppTopbar({ onInfo }: { onInfo: () => void }) {
  return (
    <header className="topbar">
      <a className="brand" href="#top" aria-label="Robotaxi thesis lab">
        <img src="/uncertainty-mark.svg" alt="" width="32" height="32" />
        <strong>Robotaxi thesis lab</strong>
      </a>
      <nav className="topbar-links" aria-label="Resources">
        <a
          className="text-button"
          href="https://miguelcorderocollar.com/documents/Tesla%20Robotaxi%20-%20Master%20Thesis.pdf"
          target="_blank"
          rel="noopener noreferrer"
        >
          Thesis <span aria-hidden="true">↗</span>
        </a>
        <button
          type="button"
          className="text-button"
          onClick={() => onInfo()}
        >
          Info <span aria-hidden="true">ⓘ</span>
        </button>
      </nav>
    </header>
  );
}
