# Unreal Engine game project — PikasStudio

This repository uses PikasStudio to plan and govern an Unreal Engine game. The actual project engine version is recorded by the `.uproject` file and installed Editor; never assume a version from this starter. The intended default is Unreal Engine 5.8 when installed and compatible with the project. Use `docs/studio-operations.md` and the Markdown records under `production/` for this Unreal project; the machine-validated studio/evidence CLI is Unity-specific.

## Working agreements

- When using any PikasStudio skill, select its Unreal route and read its `references/unreal.md`. Each specialist has an Unreal workflow; the Unity operation references and their CLI/evidence contracts do not apply here.
- Preserve the game's approved scope, target platforms, budgets, and release criteria. Ask before changing them.
- Inspect the `.uproject`, `Config/DefaultEngine.ini`, plugin descriptors, source tree, target files, and actual installed Editor before making engine-specific choices.
- Prefer Unreal Editor APIs or an available Unreal MCP integration for editor-managed assets. Use UnrealBuildTool (UBT), Unreal Automation Tool (UAT), and Automation Tests where appropriate; confirm actual commands and options with the installed engine's `-Help` output.
- Optional live Editor tools include Epic's experimental native MCP in Unreal 5.8 and the third-party Nwiro Integration Kit. Verify the server, project, active Editor, and tool capabilities before use; read `docs/nwiro-mcp.md` for the Nwiro setup path. Use one Editor writer at a time and preview broad or destructive edits.
- Do not edit generated or machine-local content such as `Binaries/`, `DerivedDataCache/`, `Intermediate/`, `Saved/`, or IDE-generated files unless a specific task requires it.
- Keep project source, plugins, config, and content within the project's conventions. Do not regenerate project files or change engine/plugin versions without explaining the impact.
- Verify engine-facing changes with the narrowest relevant build, automation test, editor check, or packaged build. Record what actually ran and its output; never infer success.
- Treat this starter as guidance and records only. It does not install Unreal Engine, plugins, MCP servers, or project code.
- Codex maintains `production/studio-state.md`, `work-queue.md`, `decision-log.md`, `risk-register.md`, `evidence-log.md`, and `build-targets.md`. Keep evidence honest, preserve stage history, and record user stage approvals explicitly.
- Use `production/definition-of-done.md` and `docs/templates/` to capture milestone and feature checks without treating a template as evidence.
- At final release reviews, follow `docs/unreal-engine.md`'s Windows release checks: require the actual Win64 Shipping package and clean-Windows runtime prerequisite/first-launch evidence. Keep Editor/Development results labelled separately; missing or failed checks block readiness.

## Initial technical setup

Confirm the installed Unreal Editor version, project version compatibility, target platforms, project type (Blueprint/C++/hybrid), build configurations, source control, plugin inventory, rendering features, input setup, save strategy, and packaging requirements. Check engine integrations against their current canonical sources before recommending them. Do not install or upgrade tools automatically.
