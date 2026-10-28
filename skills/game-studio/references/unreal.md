# Unreal Engine studio operations

Read the installed `docs/unreal-governance.md` first. After explicit initialize/adopt, Unreal's `production/unreal-studio-state.json` and hash-checked history govern progress. Use `node tools/unreal/studio.mjs status` and `next`; Markdown is readable context. Damaged structured state requires recovery, never a Markdown fallback or reset. Use only Unreal's own `tools/unreal/` tools.

Read `docs/guided-development.md`, `docs/studio-operations.md`, and `production/studio-state.md` in the selected project. Use Unreal's own structured records and tools; the Unity operation reference does not apply.

- `start`, `onboard`: inspect the actual `.uproject` and project facts, explain the current state, capture the smallest player loop in `design/game-vision.md`, and choose one useful next task. For a fresh project, use [unreal-quickstart.md](unreal-quickstart.md).
- `adopt`, `project-stage-detect`, `reverse-document`: inventory the existing game, architecture, plugins, builds, and observed behavior. Separate facts from assumptions, record gaps, and propose a stage for the user's approval.
- `status`, `next`: run Unreal `status` / `next` and read the structured queue/defects plus relevant risk/evidence notes. Select a ready current-stage task with inputs, a concrete result, verification, and a stop condition. Address current blockers and failed checks first.
- At `complete`, report the approved release and wait for a new request. At shipment-ready offer handover/publication; do not consume unrelated or leftover starter tasks. Offline games do not require a live-service phase.
- `gate-check`: compare the actual candidate and evidence with [lifecycle.md](lifecycle.md) and `production/definition-of-done.md`. Use Unreal's `gate-check` and inspect its missing/failed evidence; a document alone cannot pass a gate.
- `advance-stage`: after the user approves that review, use Unreal's `approve --gate STAGE` with the actual approver/reason. Keep the readable decision notes. Reopened or invalidated checks retain their old history and need fresh evidence.
- `skill-test`, `skill-improve`: use an isolated fixture or read-only inspection to assess routing and outputs. Keep generated review artifacts outside real game content.

Use the domain skill's Unreal branch for implementation. Maintain required acceptance and selected/deferred scope in `production/feature-traceability.md` and `content-inventory.md`. Meaningful scope changes and milestone transitions need actual user approval. Record an exact known-bug risk acceptance with its affected candidate and review date; never silently waive blockers.

At shipment-ready, offer handover or a separate publication decision. Channel/candidate changes renew affected release checks and approval. No progress record grants permission for spending, accounts, uploads, or publication.
