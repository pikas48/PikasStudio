# Unreal Engine game design

Read the approved `design/game-vision.md`, `design/game-design-document.md`, `production/studio-state.md`, and `feature-traceability.md`. Use Markdown decisions/evidence through `docs/studio-operations.md`; Unity state schemas and approval commands do not apply.

- `map-systems`, `design-system`: express the player rules, state changes, tunable data, feedback, edge cases, and acceptance criteria. Link each selected feature to its story/specification and checks in `production/feature-traceability.md`.
- `review-all-gdds`, `consistency-check`, `design-review`: compare the documented rules with actual Unreal assets/code and observed gameplay; report contradictions, evidence, severity, and decisions needed.
- `propagate-design-change`: map consequences for Blueprint/C++ behavior, content, UI, input, saves, audio, localization, performance, and release checks before implementation.
- `balance-check`: define repeatable scenarios and expected ranges, then use actual play/measurement results to propose bounded tuning.
- `content-audit`: compare the actual playable content with scope, pacing, variety, accessibility, and localization using `production/content-inventory.md`.

Use the foundation skill's Unreal branch for architecture. Record user-approved changes to required behavior in `production/decision-log.md`; preserve the old scope/evidence and repeat affected checks.
