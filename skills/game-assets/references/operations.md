# Asset operations

This reference is the Unity branch. For Unreal Engine operations, use [unreal.md](unreal.md) instead.

- `art-bible`: define visual language, references, constraints, readability, color, camera, and platform budgets.
- `asset-spec`: specify an asset's purpose, dimensions, formats, naming, variants, import settings, dependencies, and acceptance checks.
- `asset-audit`: inventory missing, duplicate, oversized, incorrectly imported, unlicensed, or unused assets.
- `license-audit`: record source, license, attribution, hash, restrictions, and project admission decision for every external/generated asset.
- `import-budget`: set texture, mesh, shader, audio, memory, and loading budgets per target platform.
- `audio-pipeline`: classify clips, choose import/load settings, route mixers, and verify memory/playback behavior.
- `asset-admission`: dry-run package admission, resolve license/integrity blockers, use existing scope authorization for routine authored assets (request approval for purchases or new external scope), then verify the receipt.

Read the installed ownership evidence contract for resolved-package discovery. Built-in and external local runtime packages need their real Editor-resolved metadata and reviewed rights, not false non-shipping exclusions. Export metadata copies into a unique run, import the export, then collect package-identity; do not alter Library or external package folders. Refresh discovery after relocation or package changes while retaining old copies as history.

Unchanged rediscovery must not demand another ownership review or new ledger paths: the previous hashed metadata/export remains valid if its identity matches current resolved facts. New export paths alone are not package changes. Runtime Resources in Tests/_Prototypes and actual candidate asset_dependencies need coverage even when their parent folder is normally excluded; only truly non-shipping test data is omitted. Actual dependency facts come from the build helper, not a guessed inventory.

The Windows build helper also collects target-compatible PluginImporter inclusion facts into plugin_dependencies and asset_dependencies. A Tests folder or claimed Editor-only package does not override those facts. Remove contradictory exclusions and retain real reviewed ownership; do not silence the check with a renamed folder.

For ordinary asset-admission retain the actual reviewed proof hash from `ownership-proof --file REAL_RECORD` as license_sha256. A matching package_identity.license_sha256 can supply the package proof. Before asset-audit use `ownership-snapshot --id BUILD_ID --out production/runs/RUN/ownership.json`, then review the captured source/rights/coverage facts. Include the snapshot as both hashed input and artifact and its returned ownership_hash in the report. Changed proof or relevant ownership facts require review and a fresh audit; notes and unchanged discovery do not. Old audits remain history, not current certification. Codex handles the commands and bookkeeping; the beginner decides only real licensing ambiguity, purchases or scope.
