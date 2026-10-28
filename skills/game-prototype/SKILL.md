---
name: game-prototype
description: Plan, build, evaluate, and retire game prototypes, then define and verify a production-quality vertical slice. Use to answer risky questions before full production or to run prototype and vertical-slice gates.
---

# Game Prototype

Use prototypes to answer bounded questions, not to accumulate an accidental production codebase.

## Engine route

If there is only an idea and no engine project yet, use the user's explicitly chosen engine, or explain a recommended engine and ask for the choice. Use that engine's vision/design route to establish the smallest loop, then guide project creation through its foundation route. Do not default to Unity, invent installed versions, or require the beginner to choose unfamiliar architecture. Installing an engine, SDK or paid integration still needs approval.

Identify the engine from the actual project descriptor (`.uproject` for Unreal, or Unity's project folders/version file). For **Unreal Engine**, read [references/unreal.md](references/unreal.md), complete the selected operation there, and skip the Unity workflow and its operation references below. For **Unity**, continue below. Resolve an ambiguous project identity before engine changes.

## Unity workflow

1. Select `prototype-plan`, `prototype`, `prototype-review`, `promote-or-discard`, `vertical-slice-plan`, `vertical-slice`, or `gate-check`.
2. Read [references/operations.md](references/operations.md).
3. Define the hypothesis, success metric, timebox, disposable boundaries, and evidence before implementation.
4. Keep Unity prototype code under `Assets/_Prototypes/<experiment>/` with an explicit scene and assembly boundary; keep reports under `production/prototypes/`. Do not let prototype scenes or Resources content enter a release build.
5. Treat the vertical slice as a representative production pipeline: gameplay, art, audio, UX, saves, performance, tests, and target-device evidence.

Prototype completion does not imply production readiness. A vertical-slice gate passes only when the slice demonstrates repeatable quality and a credible cost for producing the rest of the game.

A later failed experiment blocks an older pass. Distinguish a broken/incomplete run from a fully observed negative hypothesis. Use an actual superseding recheck for repairs, or the installed resolve-prototype procedure for an explicitly approved pivot/discard; never rewrite a failure as a pass.
