---
name: game-live
description: Operate a shipped game through launch monitoring, telemetry, crashes, support, incidents, hotfixes, and safe post-launch content updates. Use only after a release or when preparing live-service operations.
---

# Live Game Operations

Protect players and the release while learning from real usage.

## Engine route

If there is only an idea and no engine project yet, use the user's explicitly chosen engine, or explain a recommended engine and ask for the choice. Use that engine's vision/design route to establish the smallest loop, then guide project creation through its foundation route. Do not default to Unity, invent installed versions, or require the beginner to choose unfamiliar architecture. Installing an engine, SDK or paid integration still needs approval.

Identify the engine from the actual project descriptor (`.uproject` for Unreal, or Unity's project folders/version file). For **Unreal Engine**, read [references/unreal.md](references/unreal.md), complete the selected operation there, and skip the Unity workflow and its operation references below. For **Unity**, continue below. Resolve an ambiguous project identity before engine changes.

## Unity workflow

1. Select `launch-monitor`, `incident`, `hotfix`, `telemetry-review`, `support-triage`, `content-update`, `live-ops-plan`, or `team-live-ops`.
2. Read [references/operations.md](references/operations.md).
3. Use the release's known-good build, telemetry definitions, support channels, severity policy, rollback plan, and save-compatibility policy.
4. Separate observation, hypothesis, mitigation, communication, verification, and postmortem.
5. Never access production credentials or deploy a live change without explicit authorization and the required receipt.

For optional backend, multiplayer, IAP, achievements, cloud saves, or remote-config work, hand the implementation to the relevant Unity live-game skill and record the dependency in studio state.
