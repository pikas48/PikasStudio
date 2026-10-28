---
name: game-experience
description: Design and review player-facing UX, UI, controls, accessibility, input, onboarding, and localization for a complete game. Use for interaction and comprehension problems, not gameplay system ownership.
---

# Game Experience, Accessibility, and Localization

Make the intended game legible, usable, inclusive, and testable on every approved target platform.

## Engine route

If there is only an idea and no engine project yet, use the user's explicitly chosen engine, or explain a recommended engine and ask for the choice. Use that engine's vision/design route to establish the smallest loop, then guide project creation through its foundation route. Do not default to Unity, invent installed versions, or require the beginner to choose unfamiliar architecture. Installing an engine, SDK or paid integration still needs approval.

Identify the engine from the actual project descriptor (`.uproject` for Unreal, or Unity's project folders/version file). For **Unreal Engine**, read [references/unreal.md](references/unreal.md), complete the selected operation there, and skip the Unity workflow and its operation references below. For **Unity**, continue below. Resolve an ambiguous project identity before engine changes.

## Unity workflow

1. Select `ux-design`, `ux-review`, `accessibility-check`, `control-scheme`, `onboarding`, or `localize`.
2. Read [references/operations.md](references/operations.md) and use the project's approved vision and design rules.
3. Specify flows, states, feedback, error recovery, input mapping, localization constraints, accessibility settings, and acceptance tests.
4. Verify UI behavior in the real Unity scene or prefab context; do not invent screenshots as evidence.

Keep game state in gameplay systems, keep presentation replaceable, and identify translation, text expansion, font, contrast, motion, audio, and remapping risks before content lock.
