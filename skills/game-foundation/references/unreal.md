# Unreal Engine foundation notes

Read the installed `docs/unreal-governance.md` first. After explicit initialize/adopt, Unreal's `production/unreal-studio-state.json` and hash-checked history govern progress. Use `node tools/unreal/studio.mjs status` and `next`; Markdown is readable context. Damaged structured state requires recovery, never a Markdown fallback or reset. Use only Unreal's own `tools/unreal/` tools.

Inspect the real project before changing it. Read the `.uproject` descriptor, `Config/DefaultEngine.ini`, source targets, `Build.cs` files, plugin descriptors, Content structure, and repository history. Confirm the installed Editor version and its compatibility with the project; Unreal 5.8 is the intended baseline only when that version is actually installed and selected.

Record project type (Blueprint, C++, or hybrid), target platforms, build configurations, rendering requirements, input configuration, plugin inventory, source-control policy, test plan, save compatibility strategy, and performance/memory budgets. Prefer the project's existing conventions and add dependencies only for an approved requirement.

Use `docs/unreal-governance.md`, Unreal's structured state and readable setup records for the selected operation:

- `setup-engine`: record actual Editor/project/plugin and connection facts in `production/engine-setup.md`. Plugin presence does not establish a connected Editor. Use `docs/unreal-mcp.md` for Epic's native route and `docs/nwiro-mcp.md` for optional Nwiro setup; check current versions and compatibility rather than assuming the template baseline is current.
- `bootstrap-project`: after setup, establish the smallest appropriate Source/Content/Config/module boundaries, actual build targets, and relevant Unreal Automation/editor checks; an empty harness is not a passing test.
- `create-architecture`, `architecture-review`, `architecture-decision`, `create-control-manifest`: maintain `docs/architecture/technical-design.md` and focused decisions with ownership, data flow, allowed paths, generated outputs, tradeoffs, and revisit triggers.
- `build-matrix`, `ci-setup`: record real UBT/UAT targets and required SDKs in `production/build-targets.md`; build automation must use the installed engine and retain raw results without storing credentials.
- `save-versioning`, `security-audit`: maintain `production/save-compatibility.md`, inspect actual trust/data boundaries, and define relevant verification. Save tests use copied/synthetic data.

Use `production/performance-baselines.md` for budgets, `test-coverage.md` for actual Unreal test/scenario coverage, and `evidence-log.md` for observed results. Unity CLI/MCP checks are not Unreal operations.

Keep iteration/Editor targets distinct from the final Win64 Game Shipping target in the build matrix. Plan runtime prerequisites separately from build SDKs, including how each selected channel supplies them and an approved clean Windows baseline for verification. Follow `docs/unreal-engine.md`'s final Windows release checks; existing development tools/runtimes on the authoring PC cannot establish customer-install readiness.

Use Unreal Editor APIs or a verified Unreal MCP connection for editor-managed assets. Options include the experimental Unreal 5.8 native MCP and, if licensed and installed, the third-party Nwiro Integration Kit; see the installed project's `docs/nwiro-mcp.md`. Confirm the connected project and available capabilities before writes. Keep one editor writer at a time. Use UBT for C++ builds and UAT/Automation Framework for suitable tests and packaging; check the installed engine's help because command options and target names depend on the project. Treat a successful compile, test, package, and human playthrough as separate evidence.

Do not use `tools/unity/` scripts, Unity CLI/MCP instructions, or Unity-specific `tools/studio` validation as Unreal checks. Unreal uses its independent `tools/unreal/studio.mjs` and managed `run.mjs` adapters. Maintain decisions and evidence in the project records and report actual commands and outcomes. Never install Unreal, plugins, SDKs, or MCP configuration automatically.

The installed `tools/unreal/README.md` describes bounded project/source/package
facts that can support this work. They do not establish a successful run, a
Shipping configuration or an approval. Use the optional roles under `.codex/`
only when delegation is authorized; otherwise perform the bounded task directly.
