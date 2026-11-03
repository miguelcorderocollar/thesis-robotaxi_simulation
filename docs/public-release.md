# Public repository review

Reviewed on 3 November 2026 before updating production from `main`.

## Repository presentation

The README links to the live model and thesis PDF, explains the Python-to-web adaptation, documents local setup and verification, and separates the application from the archived research artifacts. The repository About description, website URL and topics point readers to the live app. Input provenance and reuse limits are recorded in `legacy/data/README.md`.

No general open-source license has been selected. The font retains its bundled SIL license; third-party research inputs and archived reference images have separate provenance and do not acquire new reuse rights from being in this repository.

## Focused checks

A read-only scan of the 19 reachable commits and tracked files found no credential-like tokens, private-key markers, common absolute user paths or email patterns. The thesis CSVs appear to contain research assumptions and aggregate series. The notebook contains executed results and embedded plots; scans of its outputs found no credential patterns or private paths. This is a focused review, not a guarantee that every possible sensitive value has been detected.

Local working design drafts and generated assets that were not tracked were left out of the release. No environment files, local Vercel links, dependency directories or build outputs are tracked.

## Delivery

The Vercel project `robotaxi-thesis-lab` is linked to `miguelcorderocollar/thesis-robotaxi_simulation`, with production branch `main` and app root `web`. The custom production hostname is `master-thesis.miguelcorderocollar.com`. GitHub Actions runs type checking, tests and a production build on pushes and pull requests to `main`, using Node.js 24 and commit-pinned actions. These checks report CI status; Vercel's Git integration builds independently.

The app's Info dialog explains the thesis origin and browser adaptation and links to both the thesis PDF and GitHub. The original range interpretation, uncertainty, regional coverage and reproducibility notes remain available there.
