---
name: game-develop
description: Prepare, implement, review, and close approved game-development stories, including coordinated combat, UI, audio, narrative, and level feature teams. Use for production implementation after design and readiness criteria exist.
---

# Game Develop

Deliver one coherent, tested story at a time while protecting architecture, scope, and player-facing intent.

## Engine route

If there is only an idea and no engine project yet, use the user's explicitly chosen engine, or explain a recommended engine and ask for the choice. Use that engine's vision/design route to establish the smallest loop, then guide project creation through its foundation route. Do not default to Unity, invent installed versions, or require the beginner to choose unfamiliar architecture. Installing an engine, SDK or paid integration still needs approval.

Identify the engine from the actual project descriptor (`.uproject` for Unreal, or Unity's project folders/version file). For **Unreal Engine**, read [references/unreal.md](references/unreal.md), complete the selected operation there, and skip the Unity workflow and its operation references below. For **Unity**, continue below. Resolve an ambiguous project identity before engine changes.

## Unity workflow

1. Select `story-readiness`, `dev-story`, `story-done`, `code-review`, `team-combat`, `team-ui`, `team-audio`, `team-narrative`, or `team-level`.
2. Read [references/operations.md](references/operations.md).
3. Confirm the story has approved behavior, bounded files or systems, dependencies, acceptance criteria, and a test plan.
   Keep player-facing criteria in player_acceptance or the linked story/specification Acceptance criteria section. Both are verification inputs; moving files or adding handoff notes is not a scope change, but changing what must work needs approval and affected rechecks.
4. For cross-domain work, delegate independent analysis to the matching project agents and integrate their findings into one implementation plan. Avoid multiple agents editing the same files concurrently.
5. Implement the smallest complete change, run proportionate verification, review the diff, and attach evidence before proposing `story-done`.
   Update named-test coverage and feature/content links with the actual candidate receipts. Record discovered bugs in `production/defects.json`. Keep the active work-queue task open until its completion check passes.

Do not start an unready story just because implementation seems obvious. Return missing design, asset, UX, architecture, or test decisions to their owning skill.
