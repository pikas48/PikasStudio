---
name: game-production
description: Convert approved game scope into epics, stories, estimates, milestones, sprint plans, dependency and risk tracking, status reports, retrospectives, and technical-debt decisions. Use for production management rather than product or code decisions.
---

# Game Production

Keep the plan honest, evidence-based, and tied to a shippable scope.

## Workflow

1. Read the current gate, scope, risks, budgets, and milestone from `production/studio-state.json`.
2. Select `create-epics`, `create-stories`, `estimate`, `sprint-plan`, `sprint-status`, `milestone-review`, `risk-review`, `dependency-review`, `content-lock`, `retrospective`, or `tech-debt`.
3. Read [references/operations.md](references/operations.md).
4. Give every story an owner domain, dependencies, acceptance criteria, test evidence, and definition of done.
   Maintain the small `production/work-queue.json` with current-stage tasks and explicit dependency IDs. Keep `current_work.story` aligned with the active task; `next` selects ready tasks from the queue. Mark done only after verification and a handoff, not after code or documents merely exist.
5. Surface scope pressure explicitly. Recommend cuts before silently moving dates or reducing quality gates.
6. Before slice approval, record the small required feature/content list and concrete player-facing acceptance for every must-have feature. Use player_acceptance in traceability or the Acceptance criteria section of linked stories/specifications; both count when present. The milestone refuses missing criteria and saves its approved baseline. Later removals, demotions or changed passing criteria require actual approval through approve-requirements and affected rechecks; routine notes, equivalent story-file moves, completion links and coding details do not need another scope choice. Validate work-queue stages, field types and dependency loops rather than silently skipping malformed tasks.

Do not mark work complete based only on a status claim. Use merged changes, test/build evidence, approved artifacts, or recorded waivers.

An unchanged requirements approval is a no-op. Early-stage reopening archives the old baseline until the new slice is approved. Content file mappings are verification inputs, not another scope decision; refresh affected checks and links after a mapping change. Use the installed recovery procedure for a missing/damaged baseline instead of discarding history.
