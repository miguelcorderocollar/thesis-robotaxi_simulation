# Project documentation

- [Browser app guide](../web/README.md): setup, configuration and verification.
- [Architecture](architecture.md): repository layout and browser worker flow.
- [Release review](design/11-ui-review-and-release.md): current UI, scope and verification limits.
- [Feature audit](design/10-feature-completeness-audit.md): historical comparison with the original notebook, with resolved findings identified.
- [October implementation record](design/09-ui-motion-implementation.md): earlier design and motion decisions, superseded where noted by the release review.
- [Original thesis notebook](../legacy/robotaxi-thesis-model.ipynb): Python research model.

The public application lives in `web/`. Its simulation engine runs in a browser Web Worker. The Python code under `model/` remains a research reference and is not the deployed runtime.
