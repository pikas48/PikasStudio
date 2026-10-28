---
name: game-optimize
description: Diagnose and improve measurable game performance, loading, memory, rendering, build size, and final polish using reproducible baselines and bounded goals. Use after a scenario or profile exists.
---

# Game Optimization and Polish

Optimize from evidence, not intuition.

## Engine route

If there is only an idea and no engine project yet, use the user's explicitly chosen engine, or explain a recommended engine and ask for the choice. Use that engine's vision/design route to establish the smallest loop, then guide project creation through its foundation route. Do not default to Unity, invent installed versions, or require the beginner to choose unfamiliar architecture. Installing an engine, SDK or paid integration still needs approval.

Identify the engine from the actual project descriptor (`.uproject` for Unreal, or Unity's project folders/version file). For **Unreal Engine**, read [references/unreal.md](references/unreal.md), complete the selected operation there, and skip the Unity workflow and its operation references below. For **Unity**, continue below. Resolve an ambiguous project identity before engine changes.

## Unity workflow

1. Select `perf-profile`, `visual-diagnosis`, `memory-budget`, `loading-budget`, `build-size`, or `team-polish`.
2. Read [references/operations.md](references/operations.md).
3. Capture or inspect a sealed baseline, exact target metric, scenario, target hardware, and path allowlist.
4. Make a bounded change, rerun the same scenario, compare results, and stop when the goal is met or the iteration ceiling is exhausted.
5. Use `$game-visual-debugging` for render diagnosis and `$game-performance-optimization` for sealed metric goals when available.

Do not claim causality from a screenshot alone. Preserve baseline and candidate run IDs and keep polish work subordinate to the approved scope.
