---
name: game-foundation
description: Establish or review a game's Unity or Unreal Engine project foundation, architecture, dependencies, CI, build matrix, save compatibility, technical budgets, security, and architecture decisions. Use before or during technical pre-production and for material platform changes.
---

# Game Foundation

Build the smallest technical foundation that can carry the approved game to release.

## Engine route

If there is only an idea and no engine project yet, use the user's explicitly chosen engine, or explain a recommended engine and ask for the choice. Use that engine's vision/design route to establish the smallest loop, then guide project creation through its foundation route. Do not default to Unity, invent installed versions, or require the beginner to choose unfamiliar architecture. Installing an engine, SDK or paid integration still needs approval.

Identify the engine from the actual project descriptor (`.uproject` for Unreal, or Unity's project folders/version file). For **Unreal Engine**, read [references/unreal.md](references/unreal.md), complete the selected operation there, and skip the Unity workflow and its operation references below. For **Unity**, continue below. Resolve an ambiguous project identity before engine changes.

## Unity workflow

1. Inspect the real engine version, dependencies/plugins, rendering configuration, target platforms, repository state, and existing architecture. Never infer them from directory names alone.
2. Select `setup-engine`, `bootstrap-project`, `create-architecture`, `architecture-decision`, `architecture-review`, `create-control-manifest`, `build-matrix`, `ci-setup`, `save-versioning`, or `security-audit`. `unity-cli-check` and `unity-mcp-check` apply only to Unity projects.
3. Read [references/operations.md](references/operations.md) and [references/unity.md](references/unity.md).
4. Separate required release foundations from optional infrastructure. Add packages only when a project requirement justifies them.
5. Verify changes with the relevant Unity compile, Edit Mode, Play Mode, or build path; never claim a check ran without its output.

On the first `setup-engine` pass run the live Unity integration preflight in `references/operations.md`: inspect MCP configuration/connection, compare CLI and MCP versions with current canonical releases and compatibility, and suggest missing or outdated tools for approval. Never install the CLI, Pipeline package, MCP server, or MCP configuration automatically.

Do not hand-edit Unity scenes, prefabs, `.meta` files, or serialized assets when Unity Editor APIs or an available Unity tool can make the change safely. Unity CLI and Unity MCP are optional live-Editor paths; if either is unavailable, use the documented alternative. Never modify `Library`, `Temp`, `Logs`, `obj`, generated solution files, or user-local settings.

Read the installed package/evidence standards for loaded-package exports when built-in or external local package metadata is needed. Discovery copies metadata into bounded run records; it never installs packages or edits caches.
