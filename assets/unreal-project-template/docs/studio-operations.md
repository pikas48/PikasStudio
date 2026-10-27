# Studio workflow for Unreal Engine

This is the manual record path for Unreal projects. PikasStudio's current `tools/studio` state, evidence, and gate CLI is Unity-specific and must not be used to validate Unreal work. The shared Codex skills still support planning, design, production, quality, release, and live operations. See `docs/guided-development.md` for the beginner-facing order of work.

## Start or adopt

1. Read `docs/guided-development.md` and `production/studio-state.md`.
2. Inspect the actual `.uproject`, installed Editor version, project type, targets, plugins, source control, and existing game. Do not infer facts from the starter.
3. For a new idea, maintain `design/game-vision.md` and clarify the core loop before gameplay code; for an existing project, inventory its actual play loop and architecture before proposing a stage.
4. Record only real facts, key decisions, risks, and the next task in the Markdown records under `design/` and `production/`.
5. Recommend one bounded next step and explain why it helps the player. Pause for user decisions on product scope, budget, accounts, licensing, privacy, or release.

## Plan, build, and verify

Each PikasStudio skill has an Unreal route in `references/unreal.md`. Read the selected specialist's Unreal reference before its operation; use `production/README.md` to find the matching project records.

Use the lifecycle in PikasStudio's `game-studio` skill and `production/definition-of-done.md`, adapted to the actual Unreal project. Keep one ready task in `production/work-queue.md`. Use the smallest relevant Unreal Editor, UBT, UAT, Automation Framework, packaged-build, or human-play check. Record the exact target, candidate, method, outcome, evidence path, and limits in `production/evidence-log.md`. Record actual engine/tool discoveries in `production/engine-setup.md`.

Nwiro or Unreal MCP can perform editor actions but do not certify a build, gate, or human playthrough. For Nwiro setup and safe use, read `docs/nwiro-mcp.md`. For engine/build facts, read `docs/unreal-engine.md` and `production/build-targets.md`.

## Gate reviews and stage changes

1. Read the current approved scope, stage, open failures, risk register, and relevant evidence.
2. Compare the real evidence with the next stage's purpose and minimum evidence in PikasStudio's lifecycle reference. A document's existence is not proof that the game behavior works.
   For release-candidate, ship-ready, and shipment-ready, apply the final Windows release checks in `docs/unreal-engine.md`: actual Win64 Shipping output, correctly labelled Editor/Development evidence, and verified runtime prerequisite delivery/first launch on a clean Windows baseline. Missing or failed checks block readiness.
3. Record a gate recommendation and missing evidence in `production/studio-state.md`. Do not mark it approved on the user's behalf.
4. Show the user the playable/build result, evidence, limits, and remaining risk. Advance only after explicit user approval; record approver/date, stage, scope, and candidate in the append-only stage history and decision log.
5. If a change invalidates an earlier result, mark the affected review reopened and collect fresh evidence. Preserve the earlier history.

At slice approval, preserve a dated copy of the approved scope, acceptance criteria, budgets, and target matrix with the approval and candidate identity. Link that copy from the decision log. Review later work against it; record and seek approval for scope changes rather than silently editing the baseline. This is a manual review process.

## Status and handoff

At session start, summarize the actual stage, current task, latest evidence, blockers, and next recommendation. Keep the queue short. At shipment-ready, offer handover or a separately authorized publication decision; never publish or create accounts automatically.

These Markdown records are human-readable and maintained by Codex. They have no automated schema validation, immutable receipt enforcement, or CLI gate certification for Unreal projects.
