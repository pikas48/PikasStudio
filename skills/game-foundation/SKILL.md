---
name: game-foundation
description: Establish or review a game's Unity project foundation, architecture, packages, CI, build matrix, save compatibility, technical budgets, security, and architecture decisions. Use before or during technical pre-production and for material platform changes.
---

# Game Foundation

Build the smallest technical foundation that can carry the approved game to release.

## Workflow

1. Inspect the real engine version, packages, render pipeline, target platforms, repository state, and existing architecture. Never infer them from directory names alone.
2. Select `setup-engine`, `bootstrap-project`, `create-architecture`, `architecture-decision`, `architecture-review`, `create-control-manifest`, `build-matrix`, `ci-setup`, `save-versioning`, `security-audit`, `unity-cli-check`, or `unity-mcp-check`.
3. Read [references/operations.md](references/operations.md), and read [references/unity.md](references/unity.md) for Unity work.
4. Separate required release foundations from optional infrastructure. Add packages only when a project requirement justifies them.
5. Verify changes with the most relevant available Unity compile, Edit Mode, Play Mode, or build check.

On the first `setup-engine` pass, run the live integration preflight in `references/operations.md`: inspect the project for MCP configuration/connection, compare installed CLI and MCP versions with their current canonical releases and Unity compatibility, report missing or outdated pieces, and suggest setup or upgrade options for user approval. Never assume a preset version is current, and do not install the CLI, Pipeline package, MCP server, or MCP configuration automatically.

Do not hand-edit Unity scenes, prefabs, `.meta` files, or serialized assets when Unity Editor APIs or an available Unity tool can make the change safely. Unity CLI and Unity MCP are optional live-Editor paths; if either is unavailable, use the documented alternative. Never modify `Library`, `Temp`, `Logs`, `obj`, generated solution files, or user-local settings.

Read the installed package/evidence standards for loaded-package exports when built-in or external local package metadata is needed. Discovery copies metadata into bounded run records; it never installs packages or edits caches.
