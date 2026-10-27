# Foundation operations

This reference is the Unity branch. For Unreal Engine operations, use [unreal.md](unreal.md) instead.

Foundation work must produce a package/editor facts record, an architecture/control decision, and a reproducible verification command. Never install optional packages merely because an agent exists.

- `setup-engine`: verify Unity engine facts, source control, dependency/package baseline, folder policy, Editor version, and optional live-Editor integrations. Follow [unity.md](unity.md) and the preflight below.
- `bootstrap-project`: require the first `setup-engine` result, then create the smallest Unity structure, dependency decision record, local verification command, and build matrix. Establish Edit Mode and Play Mode test paths. Implement real game-specific checks; empty harnesses do not count as passed. Verify compile/package compatibility before gameplay work.
- `create-architecture`: document runtime boundaries, data flow, ownership, serialization, scenes, and extension points.
- `architecture-decision`: write an ADR with options, tradeoffs, decision, consequences, and revisit trigger.
- `architecture-review`: inspect implementation against the approved architecture and identify drift.
- `create-control-manifest`: define allowed paths, generated files, ownership, budgets, and high-risk mutations.
- `build-matrix`: define deterministic builds for every approved platform and configuration.
- `ci-setup`: create validation and build jobs without storing credentials in the repository.
- `save-versioning`: define schema versioning, migration, corruption recovery, and backward-compatibility tests.
- `security-audit`: inspect secrets, trust boundaries, network authority, input validation, and release exposure.
- `unity-cli-check`: check the installed CLI, connected Editor, Pipeline readiness, project path, and writer lease; choose CLI, MCP, or batch without installing anything automatically.
- `unity-mcp-check`: detect the connected project/scene/editor state and safe capabilities, acquire the single-writer decision, and choose a CLI/script fallback when it is not available.

## `unity-cli-check`

Run `unity version --format json` (or `unity --version` for older releases), then use the installed CLI's read-only upgrade/changelog check to compare it with the latest release in the selected channel. Run `unity status --project-path PATH --format json --no-banner` for the connected Editor. Record installed version, latest available version/channel, whether an update is recommended, whether a supported Editor is connected, whether the Pipeline package is present, and which verification path was selected. Do not run the self-update, install the Pipeline package, start an Editor, or mutate project files during this check. If CLI is unavailable or the Editor is in Safe Mode, use MCP when connected or the scripts under `tools/unity/`.

## First `setup-engine` prompt: live integration preflight

The first `setup-engine` pass must check both optional live-Editor paths before package or architecture decisions:

1. Inspect `ProjectSettings/ProjectVersion.txt`, `Packages/manifest.json`, `Packages/packages-lock.json`, project-local MCP configuration, and the Codex tool/session context. Do not infer an MCP connection from a package name alone; report whether a server is actually connected and which project/scene it exposes.
2. Run the read-only Unity CLI checks from `docs/unity-mcp.md`: discover `unity`, report its installed and latest available versions/channel, and, when a project is open, query `unity status --project-path PATH --format json --no-banner`. Check whether `com.unity.pipeline` is installed before recommending CLI Editor commands.
3. Inspect the MCP server identity and installed package/server versions. For Coplay, compare the project package and server with the current [GitHub release](https://github.com/CoplayDev/unity-mcp/releases); for another MCP, use its configured canonical repository or registry. Do not treat a hard-coded version as current. Check Unity-version compatibility before recommending an update.
4. Report a capability matrix: CLI installed/latest or outdated, CLI connected/not connected, Pipeline installed/not installed/not applicable, MCP connected/latest or outdated/unknown, and the safe fallback (`tools/unity/`).
5. If either integration is missing or outdated, suggest the appropriate setup or upgrade as an explicit user choice. For CLI, suggest the standalone CLI update command only after showing the available version/channel. For MCP, suggest updating the package/server from its canonical source only after showing the installed version, latest version, and Unity compatibility. Do not install software, add packages, or change MCP configuration automatically during `setup-engine`.
6. Record the result and the user's choice in the foundation facts/package decision record. Continue with batch scripts if both live integrations are absent; their absence is not a failed engine setup.

Use `tools/unity/check-integrations.ps1 -ProjectPath PATH` on the actual target project for read-only package/CLI/current-release discovery. Complete its output into `production/engine-setup.json`: confirm the MCP server handshake separately, record installed server version or unknown, set `selected_path` to cli/mcp/batch and the user's `user_choice`. Queries can fail or formats change: use current canonical documentation, never infer that unknown means latest. The script never certifies a connection from a manifest alone. Verify current compatibility before suggesting an upgrade. Recheck current releases when resuming setup, when the engine changes, and before the final release freeze; do not auto-upgrade a frozen candidate.

Keep the saved editor_version aligned with actual ProjectVersion.txt and approved project state. A selected cli path requires cli.status connected and pipeline.status installed (or discovery's installed-not-connection-proof), with no contradictory disconnected fact; a selected mcp path requires mcp.status connected after the actual project handshake. Pipeline presence supplies only the package fact, never the Editor connection. Batch remains valid with missing optional tools; choose the available safe method rather than certifying a missing live integration. Codex reconciles these facts and explains any real engine/support decision.

For the selected live path retain cli.project_path or mcp.project_path from the actual connection handshake. It must be an absolute path to this same project, not just a connected label or a requested path for an unconfirmed Editor. For MCP read the active instance's actual project path; do not copy the local root into the field without checking. After a move or project switch refresh that handshake. Missing, nonexistent or different paths fail foundation-check; batch does not require either optional live connection.

Complete `production/build-targets.json` per selected target with configuration (release/development), scripting_backend (Mono/IL2CPP), architecture (x64), ordered production scenes, project-relative output ending in the chosen .exe filename and verification steps. Codex chooses ordinary technical settings and explains their player-facing effects. Helpers verify actual Editor/settings/scenes and record the recipe hash; do not silently switch settings to obtain a pass. Agree positive performance budgets and coordinate `production/save-contract.json` with `profile.saves`. Keep the initial design short: build the smallest risk prototype and first playable before expanding the full backlog.

For saving games keep current_version positive and record concrete backup_policy, migration_policy and corruption_recovery. fixtures is a unique list of project-relative test-file paths; an early plan may name files not created yet, but affected player checks and release require declared files to exist. Use copied/synthetic saves and preserve actual run evidence. Save-related snapshots bind policy/version and fixture hashes; changes need real rechecks without asking the beginner to choose internal schema details. No saving work is required for a profile that does not use saves.

MCP discovery must resolve the active embedded/local or locked package, not the first package cache. Report missing/ambiguous metadata as unknown. Compare that active package with the latest canonical release and check the server handshake separately; no preset latest version and no automatic upgrade.

## `unity-mcp-check`

Check the current Codex tool/session context for an already configured Unity MCP connection. Report the connected project, active scene or editor context, available read/write capabilities, and any trust or permission boundary. Do not install or invent an MCP server configuration. If no connection is available, point to `docs/unity-mcp.md` and the scripts under `tools/unity/` as the fallback.
