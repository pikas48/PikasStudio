# Unreal Engine game project — PikasStudio

This repository uses PikasStudio to guide an Unreal game from idea to Windows delivery. Keep explanations casual and beginner-friendly, lead the order and make routine technical decisions. Confirm the actual selected engine; never infer an installed version from this starter. Read `docs/unreal-governance.md`. Unreal's own `tools/unreal/` workflow is independent of Unity.

## Working agreements

- When using any PikasStudio skill, select its Unreal route and read its `references/unreal.md`. Each specialist has an Unreal workflow; the Unity operation references and their CLI/evidence contracts do not apply here.
- Preserve the game's approved scope, target platforms, budgets, and release criteria. Ask before changing them.
- Inspect the `.uproject`, `Config/DefaultEngine.ini`, plugin descriptors, source tree, target files, and actual installed Editor before making engine-specific choices.
- Prefer Unreal Editor APIs or an available Unreal MCP integration for editor-managed assets. Use UnrealBuildTool (UBT), Unreal Automation Tool (UAT), and Automation Tests where appropriate; confirm actual commands and options with the installed engine's `-Help` output.
- Optional live Editor tools include Epic's experimental native MCP in Unreal 5.8 and the third-party Nwiro Integration Kit. Verify the server, project, active Editor, and tool capabilities before use; read `docs/nwiro-mcp.md` for the Nwiro setup path. Use one Editor writer at a time and preview broad or destructive edits.
- Do not edit generated or machine-local content such as `Binaries/`, `DerivedDataCache/`, `Intermediate/`, `Saved/`, or IDE-generated files unless a specific task requires it.
- Keep project source, plugins, config, and content within the project's conventions. Do not regenerate project files or change engine/plugin versions without explaining the impact.
- Verify engine-facing changes with the narrowest relevant build, automation test, editor check, or packaged build. Record what actually ran and its output; never infer success.
- This starter supplies guidance, records, optional specialist roles and bounded fact helpers. It does not install Unreal Engine, plugins, MCP servers or gameplay code.
- Optional specialists follow `.codex/README.md`; use them only when delegation is authorized and available. Otherwise the lead performs the same bounded task. Review-only roles inherit session permissions; their instructions are not a separate access-control boundary.
- After explicit initialization/adoption, run `node tools/unreal/studio.mjs status` and `next` before work. The hash-checked structured state/history govern progress. Corruption needs approved recovery; do not fall back to Markdown or reset history. Opening the project never authorizes initialization or game changes by itself.
- Use `tools/unreal/run.mjs` for managed compile, Automation and package operations, with actual project-PC tool configuration and retained help. Use preplanned observations for other checks. Preserve failures, interrupted runs and matching rechecks. Source inventories and successful builds cannot replace actual player/human evidence.
- Before final review, resolve and review actual engine/plugin/toolchain/external inputs using `production/unreal-inputs.local.json`. Declared coverage is not automatic discovery of every custom build/cook dependency. Admit additional inputs found in actual build rules and verify their rights.
- For Epic's native connection read `docs/unreal-mcp.md`; for Nwiro, verify its current engine compatibility rather than assuming it supports the intended 5.8 baseline. Audit development integration/runtime exposure before delivery.
- Source-control commits, branches and pushes stay with the user's GitHub Desktop workflow unless specifically requested. Do not add Git bookkeeping as a condition of game-state tracking.
- Codex maintains the structured plan, task queue, defects, observations and approvals through `tools/unreal/studio.mjs`. Markdown state/queue/decisions/risks/design are readable context and historical notes; they never override structured progress. Keep evidence honest, preserve history and record only actual user approvals.
- Use `production/definition-of-done.md` and `docs/templates/` to capture milestone and feature checks without treating a template as evidence.
- At final release reviews, follow `docs/unreal-engine.md`'s Windows release checks: require the actual Win64 Shipping package and clean-Windows runtime prerequisite/first-launch evidence. Keep Editor/Development results labelled separately; missing or failed checks block readiness.
- Use `tools/unreal/delivery.mjs` for an exact selected ZIP/directory and separately installed payload. Optional `signing.mjs` verifies an authorized separate copy; it does not sign. Use the standalone PowerShell inventory collector on the clean PC. Never install development tools there that would mask runtime prerequisites.
- Shipment-ready is a valid handover. Publication needs a separate current candidate/delivery/channel authorization and real customer download verification for every channel. Offline games can then complete; live services need the selected support period. At complete wait for a new user request.

## Initial technical setup

Confirm the installed Unreal Editor version, project version compatibility, target platforms, project type (Blueprint/C++/hybrid), build configurations, source control, plugin inventory, rendering features, input setup, save strategy, and packaging requirements. Check engine integrations against their current canonical sources before recommending them. Do not install or upgrade tools automatically.
