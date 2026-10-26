# Unity foundation notes

Record the actual Unity editor version from `ProjectVersion.txt`, the render pipeline from packages and project settings, and the approved target platforms before choosing packages or architecture.

For a new project, establish:

- `Assets/` ownership and naming conventions, including `Assets/_Game/` and `Assets/Tests/`
- runtime, editor, tests, and tooling assembly boundaries
- scenes, prefabs, ScriptableObjects, and addressable/content ownership
- input, localization, audio, analytics, save, and build decisions
- Edit Mode and Play Mode test entry points
- deterministic build profiles, a CI-friendly command, and a reproducible build receipt
- frame-time, memory, loading, build-size, and shader budgets
- save schema version and migration policy

Prefer Unity Editor APIs, Unity CLI, or an already configured Unity MCP server for serialized assets. MCP and CLI are optional and must not block ordinary source, documentation, test, or production work. For live Editor work, use read-only CLI status first, then a targeted `unity command` with `--project-path`, `--caller plugin`, and the owning `--skill`. Keep a single-writer lease and retain the included batch scripts as the portable fallback. Treat `Library`, `Temp`, `Logs`, `obj`, generated solutions, and user settings as disposable local state.

For actual loaded-package ownership facts, the synchronous StudioBuild.ExportPackages route uses PackageInfo.GetAllRegisteredPackages, not arbitrary cache folders or a registry search. The prepare helper captures these facts into its unique run and imports the pointer. See installed docs/evidence-format.md for connected-Editor usage and metadata-only copies. Refresh on the new PC or changed Editor/manifest/lock; never copy generated caches or modify the package source. Package installation is a separate authorized asynchronous UPM operation.

Source snapshots also cover mutable local packages inside the project but outside the normal source roots. Project-local folders can use verified metadata; external folders and resolved local tarballs need actual export facts. Windows builds require the active Editor target to match and collect compatible/included plugin facts, including native or managed libraries without a scene reference. The helper never changes the target or plugin settings silently.
