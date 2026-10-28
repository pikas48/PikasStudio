# Unreal Engine assets and provenance

Read the installed `docs/unreal-governance.md` first. After explicit initialize/adopt, Unreal's `production/unreal-studio-state.json` and hash-checked history govern progress. Use `node tools/unreal/studio.mjs status` and `next`; Markdown is readable context. Damaged structured state requires recovery, never a Markdown fallback or reset. Use only Unreal's own `tools/unreal/` tools.

Read `production/asset-ledger.md`, `content-inventory.md`, `engine-setup.md`, and `docs/standards/unreal-engine.md`. Use Unreal observations and source-bound ownership groups; Unity package identity and ownership helpers do not apply.

- `art-bible`, `asset-spec`: define readability/style, purpose, naming, formats, variants, dimensions, import settings, dependencies, and acceptance for the actual Unreal project.
- `asset-admission`, `license-audit`: record the actual source, version, license/proof location, restrictions, attribution, reviewed files/hashes, and admission decision in the ledger. Include plugins and non-art runtime payloads. Existing scope covers ordinary authored assets; ask for purchases, paid jobs, unclear rights, or new external scope.
- `asset-audit`: compare ledger coverage with actual referenced/cooked assets and enabled runtime plugins. A folder name alone does not prove that content is excluded from a packaged build.
- `import-budget`, `audio-pipeline`: inspect Unreal import/compression/streaming settings and target budgets; verify visual/audio behavior and memory with real Editor/player observations.

Use Unreal Editor APIs or verified Nwiro/native MCP tools for `.uasset` and `.umap` operations. Keep original sources and rights evidence distinguishable from imported assets. Do not text-edit binary assets or change third-party plugin versions silently.

Available asset-production/vendoring tools may be used only when their supported formats and target-project behavior fit this Unreal task. Otherwise use a documented manual import; a preview does not prove final asset quality or grant rights.
