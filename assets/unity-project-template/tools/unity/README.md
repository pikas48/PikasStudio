# Unity command-line helpers

These scripts are optional fallbacks when Unity CLI and Unity MCP are not available. They do not replace the Unity Editor or Git Desktop. Run them from the project root and record the resulting log, test result, or build record under `production/evidence/` or `production/builds/`.

- `validate-project.ps1` checks the expected Unity project shape and forbidden generated folders.
- `check-cli.ps1` performs a read-only Unity CLI version/status preflight and chooses the live or batch path.
- `run-unity-tests.ps1` runs Edit Mode, Play Mode, or both through Unity batch mode.
- `build-unity.ps1` invokes a project build method for a selected target.
- `prepare-unity.ps1` imports/compiles before source fingerprints are taken.
- `verify-project.ps1` validates state, imports/compiles, builds a candidate, selects it and runs both Editor test modes against its source and target. It never claims shipment readiness.
- `check-integrations.ps1` discovers CLI/Pipeline/MCP and dynamically queries current canonical releases; MCP server handshake/version remains a separate live session check.
- `new-evidence.ps1` registers a JSON receipt spec only when its real artifact/input files exist; it never invents evidence or credentials.

Requires PowerShell 7.2+ and Node.js 20+. Always supply the actual Editor executable as `-UnityPath`, and optionally a portable Node executable as `-NodePath`. These tools do not embed this PC's paths. Only StandaloneWindows64 is supported. Build output uses a new player folder for its .exe and all companions; an existing output folder is rejected so stale files cannot enter a candidate.

Run batch only with the Editor closed and no other writer lease. Preparation, build, tests and the combined verifier acquire their own owned writer lease and release it in finally; the combined verifier holds one owner across every phase. `-LeaseOwner` is internal nested-operation coordination and must match the active parent lease. -Prepared is an internal coordination switch; do not use it to bypass a needed import. -SkipBuild requires a fresh -BuildId when running tests. Results are PowerShell objects from build/test helpers, JSON from the combined verifier; a thrown failure remains a nonzero process result. Failed receipts/logs are retained.

The helpers retain pre/post source snapshots. Import/build/test changes during execution make the run failed, even if Unity returned success; reimport, rebuild and repeat affected checks. An unsuccessful -Supersedes retry is recorded as recheck_of without clearing earlier failures. A later successful recheck must explicitly resolve all applicable failed attempts. These records do not certify produced files or bypass any player check.

Both test helpers accept -CoverageFile (default production/test-coverage.json) to derive feature/content/defect IDs from exact named passing NUnit cases. For an unchanged candidate, rerun verify-project.ps1 with -SkipBuild -BuildId ID -Supersedes FAILED_ID to explicitly resolve failed tests. Changes to game source require a new build and fresh affected verification instead. See docs/evidence-format.md for coverage and package/installed-file collection through tools/studio/delivery-tools.mjs.

For a risk prototype, use build-unity.ps1 -Development -PrototypeScene Assets/_Prototypes/YourScene.unity with a fresh Builds path. It does not modify production Build Settings. Production builds reject prototype scenes, scene dependencies and Resources assets. Keep prototype-only scripts in properly excluded assemblies/defines; folders alone do not exclude code. Both test asmdefs are included but no dummy tests are supplied: bootstrap must implement actual game rules/wiring tests before gates can pass.

Before building, Codex completes build-targets with Mono/IL2CPP, x64, planned configuration, ordered production scenes and output .exe filename. Actual Editor/settings and scene order must match; the helper records the plan hash and never silently changes the backend. Fresh run folder names may vary. verify-project chooses the planned executable name by default. MCP discovery resolves the active embedded/local/locked package and reports ambiguous caches as unknown.
