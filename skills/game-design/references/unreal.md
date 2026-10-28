# Unreal Engine game design

Read the installed `docs/unreal-governance.md` first. After explicit initialize/adopt, Unreal's `production/unreal-studio-state.json` and hash-checked history govern progress. Use `node tools/unreal/studio.mjs status` and `next`; Markdown is readable context. Damaged structured state requires recovery, never a Markdown fallback or reset. Use only Unreal's own `tools/unreal/` tools.

Read the approved `design/game-vision.md`, `design/game-design-document.md`, `production/studio-state.md`, and `feature-traceability.md`. Use Unreal plan changes and observations through `docs/unreal-governance.md`; Unity state schemas and approval commands do not apply.

- `map-systems`, `design-system`: express the player rules, state changes, tunable data, feedback, edge cases, and acceptance criteria. Link each selected feature to its story/specification and checks in `production/feature-traceability.md`.
- `review-all-gdds`, `consistency-check`, `design-review`: compare the documented rules with actual Unreal assets/code and observed gameplay; report contradictions, evidence, severity, and decisions needed.
- `propagate-design-change`: map consequences for Blueprint/C++ behavior, content, UI, input, saves, audio, localization, performance, and release checks before implementation.
- `balance-check`: define repeatable scenarios and expected ranges, then use actual play/measurement results to propose bounded tuning.
- `content-audit`: compare the actual playable content with scope, pacing, variety, accessibility, and localization using `production/content-inventory.md`.

Use the foundation skill's Unreal branch for architecture. Record user-approved changes to required behavior in `production/decision-log.md`; preserve the old scope/evidence and repeat affected checks.
