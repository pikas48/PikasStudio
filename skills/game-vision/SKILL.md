---
name: game-vision
description: Define and validate a game's concept, player fantasy, audience, market position, platforms, commercial model, scope, and greenlight criteria. Use before production scope is approved or when the product direction materially changes.
---

# Game Vision and Scope

Turn an idea into a bounded product direction that design, engineering, art, QA, and release work can use.

## Engine route

Identify the engine from the actual project descriptor (`.uproject` for Unreal, or Unity's project folders/version file). For **Unreal Engine**, read [references/unreal.md](references/unreal.md), complete the selected operation there, and skip the Unity workflow and its operation references below. For **Unity**, continue below. Resolve an ambiguous project identity before engine changes.

## Unity workflow

1. Read `production/studio-state.json` when present and preserve already approved constraints.
2. Select the operation from `brainstorm`, `quick-design`, `scope-check`, `market-check`, `platform-fit`, `commercial-model`, or `concept-greenlight`.
3. Read [references/operations.md](references/operations.md) for the selected operation.
4. Produce decision-ready options when the direction is unsettled; produce a concise artifact and evidence checklist when it is settled.
5. Update studio state only after the user accepts the scope or decision.

Do not inflate the idea into a larger game. Make exclusions, target platforms, team/time constraints, and the definition of a shippable version explicit. Treat market claims as hypotheses unless they are backed by current research.
