---
name: game-design
description: Design, map, review, balance, and propagate changes across gameplay systems, mechanics, economies, progression, content, and game-design documents. Use for design behavior and cross-system consistency, not implementation details.
---

# Game Design

Create testable game rules that reinforce the approved player fantasy and remain feasible within scope.

## Engine route

If there is only an idea and no engine project yet, use the user's explicitly chosen engine, or explain a recommended engine and ask for the choice. Use that engine's vision/design route to establish the smallest loop, then guide project creation through its foundation route. Do not default to Unity, invent installed versions, or require the beginner to choose unfamiliar architecture. Installing an engine, SDK or paid integration still needs approval.

Identify the engine from the actual project descriptor (`.uproject` for Unreal, or Unity's project folders/version file). For **Unreal Engine**, read [references/unreal.md](references/unreal.md), complete the selected operation there, and skip the Unity workflow and its operation references below. For **Unity**, continue below. Resolve an ambiguous project identity before engine changes.

## Unity workflow

1. Read the approved vision and `production/studio-state.json` before changing a system.
2. Select `map-systems`, `design-system`, `review-all-gdds`, `propagate-design-change`, `balance-check`, `content-audit`, `consistency-check`, or `design-review`.
3. Read [references/operations.md](references/operations.md) for the operation and required output.
4. Express important mechanics with inputs, state transitions, tunable data, formulas, failure cases, telemetry needs, and acceptance tests.
5. Identify downstream impacts on UX, code, assets, content, QA, saves, localization, performance, and release.

Do not prescribe engine architecture; hand technical consequences to `$game-foundation`. Do not mark a design approved without the user's decision and the relevant review evidence.
