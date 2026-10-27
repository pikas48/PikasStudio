# Unreal Engine studio operations

Read `docs/guided-development.md`, `docs/studio-operations.md`, and `production/studio-state.md` in the selected project. These operations use the Unreal starter's Markdown records. The JSON state/evidence CLI and Unity operation reference do not apply.

- `start`, `onboard`: inspect the actual `.uproject` and project facts, explain the current state, capture the smallest player loop in `design/game-vision.md`, and choose one useful next task. For a fresh project, use [unreal-quickstart.md](unreal-quickstart.md).
- `adopt`, `project-stage-detect`, `reverse-document`: inventory the existing game, architecture, plugins, builds, and observed behavior. Separate facts from assumptions, record gaps, and propose a stage for the user's approval.
- `status`, `next`: read `production/work-queue.md`, `risk-register.md`, `defects.md`, and `evidence-log.md`. Select a ready current-stage task with inputs, a concrete result, verification, and a stop condition. Address current blockers and failed checks first.
- `gate-check`: compare the actual candidate and evidence with [lifecycle.md](lifecycle.md) and `production/definition-of-done.md`. Record incomplete/fail/ready-for-approval in `studio-state.md`; a document alone cannot pass a gate.
- `advance-stage`: after the user approves that review, append the transition, scope, candidate, evidence, approver, and date to the stage history and `decision-log.md`. Reopened or invalidated checks retain their old history and need fresh evidence.
- `skill-test`, `skill-improve`: use an isolated fixture or read-only inspection to assess routing and outputs. Keep generated review artifacts outside real game content.

Use the domain skill's Unreal branch for implementation. Maintain required acceptance and selected/deferred scope in `production/feature-traceability.md` and `content-inventory.md`. Meaningful scope changes and milestone transitions need actual user approval. Record an exact known-bug risk acceptance with its affected candidate and review date; never silently waive blockers.

At shipment-ready, offer handover or a separate publication decision. Channel/candidate changes renew affected release checks and approval. No manual record grants permission for spending, accounts, uploads, or publication.
