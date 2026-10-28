# Unreal Engine project notes

Use this document for Unreal Engine work. The project's `.uproject` descriptor and the installed Editor are authoritative for the actual engine version. The template is written with Unreal Engine 5.8 as the intended baseline; verify that version is installed and supported before relying on version-specific features.

## First setup facts

Record the exact engine version and installation source; project type (Blueprint, C++, or hybrid); target platforms; default and enabled plugins; rendering path and required features; input mapping; asset and source-control policy; build configurations; automated test plan; save compatibility strategy; and performance/memory budgets.

## Build and verification

Use the project's installed engine tools. UBT compiles C++ targets, UAT drives automation and packaging, and Unreal Automation Tests cover suitable functional/editor scenarios. Check the actual engine's help and project targets before invoking commands: paths and supported flags vary across engine installs and project layouts. Do not delete generated folders as a routine cleanup step. A successful source build is not evidence of a successful packaged game or a human playthrough.

## Final Windows release checks

These are required actual checks for release-candidate, ship-ready, and shipment-ready reviews. Follow `docs/unreal-governance.md` to retain structured observations and managed runs, with readable details in `production/build-targets.md`, `release-readiness.md`, and `evidence-log.md`. Templates and file inventories alone never establish a passing player check.

- Use the actual game's **Win64 Game target in Shipping configuration** for final delivery. Record the target, effective packaging configuration, engine version, source/content identity, cook settings, and final file inventory/hashes. Development, Debug, DebugGame, Test, and Editor outputs do not satisfy final-package approval. An intentionally delivered development preview stays labelled as a preview; it does not pass these shipment-readiness checks.
- Keep Editor/Development compilation and automation results with their actual target, configuration, source identity, and coverage. They remain useful checks of the corresponding source; do not describe them as tests executed in the Shipping player. Perform the relevant packaged-player, performance, install, and human-journey checks on the actual final Shipping candidate. After signing or changing its bytes/settings, repeat affected checks on the resulting candidate.
- Record the game's runtime prerequisites and how each selected delivery channel supplies them: a prerequisite installer, app-local dependencies, or the channel's dependency installation mechanism, as appropriate for the actual engine and package. Build SDKs and plugins are separate facts. Including an installer in the archive is not evidence that the user-facing install flow executes it successfully.
- Verify prerequisite delivery and first launch in an approved clean Windows VM/image or clean PC without Unreal/Visual Studio or preinstalled non-OS prerequisites that would mask missing dependencies. Record the baseline identity, Windows version/architecture, preinstalled runtime versions, actual delivered package/channel, prerequisite actions/results, and launch evidence. Use a suitable baseline rather than uninstalling tools or runtimes from the user's normal PC. A fresh folder or user profile on a development PC does not establish this result.
- Verify the installed payload matches the candidate, then exercise normal-user startup, the core player loop, and the game's own exit/recovery paths. Retain installer/channel and game logs. A VM used for prerequisite checks does not replace the selected real hardware/performance checks or human play feedback. After separately authorized publication, verify the actual customer download/install path for each chosen channel.
- Mark missing, unavailable, or failed Shipping/prerequisite checks as incomplete or failed and keep readiness blocked. Preserve earlier evidence and explain the required recheck; never infer a pass from an Editor run or a successful launch on the development machine.

See Epic's [packaging and build-configuration guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/packaging-your-project) and [packaging prerequisite settings](https://dev.epicgames.com/documentation/en-us/unreal-engine/project-section-of-the-unreal-engine-project-settings). Confirm the options supported by the installed engine before changing the packaging recipe.

## Editor and integrations

Use Unreal Editor or a configured, verified Unreal MCP integration for editor-managed assets. Unreal 5.8 includes an experimental native MCP option; the third-party Nwiro Integration Kit is another option, documented in `docs/nwiro-mcp.md`. Treat MCP as optional. Verify the connected project and capabilities before writes, use one editor writer at a time, and keep a script/build fallback. Do not install plugins, MCP servers, or engine components without approval.

## Content and configuration

Respect the project's existing Content folder organization, asset naming, redirector handling, map conventions, and config layering. Prefer editor-supported operations for `.uasset` and `.umap` files; do not attempt to text-edit binary assets. Review plugin and engine compatibility before changing descriptors or configuration.
