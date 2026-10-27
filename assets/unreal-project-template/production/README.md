# Production records

PikasStudio uses the Markdown records in this folder for this Unreal project. Keep them current as work progresses; Codex should maintain the queue, decisions, risks, and evidence log rather than asking the beginner to operate technical forms. These records are not automatically parsed or certified by PikasStudio's Unity-only `tools/studio` CLI.

- `studio-state.md` — actual engine/project facts, current stage, active milestone, and user-approved transitions.
- `work-queue.md` — small ready-to-do queue with dependencies and completion checks.
- `decision-log.md` — consequential choices and approvals.
- `risk-register.md` — open risks, owners, mitigations, and review points.
- `evidence-log.md` — real build, test, package, and human-play observations.
- `build-targets.md` — approved platforms/configurations and build instructions.
- `engine-setup.md` — actual Editor, target, plugin, and integration facts.
- `definition-of-done.md` — game-specific evidence needed at each milestone.
- `feature-traceability.md` and `content-inventory.md` — approved scope, implementation, and verification links.
- `asset-ledger.md` — asset/plugin provenance, licenses, and shipping rights.
- `defects.md` and `test-coverage.md` — unresolved failures, regression checks, and coverage gaps.
- `performance-baselines.md` and `player-journey.md` — measured budgets and real player observations.
- `save-compatibility.md` — save contract, supported upgrades, and recovery checks.
- `release-readiness.md` and `live-ops-plan.md` — candidate delivery, approvals, support, and selected services.

Record the actual Unreal version, target platforms, build configuration, plugin decisions, and verification outcome. Never use the Unity-specific `tools/studio` commands or treat Unity evidence schemas as Unreal validation. See `../docs/studio-operations.md` for the manual stage and approval process.
