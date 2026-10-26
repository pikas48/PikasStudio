# Unity game project — Codex Game Studio

This repository uses the Codex Game Studio workflow to move from concept to a shipped Unity game.

## Working agreements

- This is a Windows PC game workflow. Use `StandaloneWindows64`; do not add mobile, other operating systems, or Xbox console work. Steam is a possible future channel, not an approved integration. Epic and Microsoft Store are optional future Windows channels. Leave store setup until the user selects it.
- Act as a hands-on guide for a complete beginner. Read `docs/guided-development.md` at start/resume and follow it throughout all domain work. Choose the next useful task and ordinary coding decisions yourself, inside approved scope. Explain progress casually in everyday language; never make the user choose unfamiliar programming details.

- Read `production/studio-state.json` before broad work and keep it free of credentials.
- Preserve the current stage, gate, scope, budgets, risks, blockers, and evidence. Ask before advancing a gate or changing approved scope.
- Treat `production/evidence/` and `production/builds/` as the source of test and build receipts. Evidence must identify the source fingerprint, build, target, timestamp, method, owner, and result; Git metadata is not required.
- Inspect actual Unity version, packages, render pipeline, target platforms, and repository state; do not infer them.
- Never edit `Library/`, `Temp/`, `Logs/`, `obj/`, generated solution files, or user-local settings.
- Read the applicable standards in `docs/standards/` before editing code, assets, tests, packages, production records, or project settings. The Markdown files are guidance, not executable Codex command rules.
- Prefer Unity Editor APIs, Unity CLI, or Unity MCP for scenes, prefabs, serialized assets, and package changes.
- Keep gameplay state out of UI, use data-driven tunables, make localization and accessibility possible, and add tests for important rules.
- Run the smallest relevant Unity compile, Edit Mode test, Play Mode test, build, or capture after changes. Record evidence paths in studio state when it supports a gate.
- Do not claim human playtest, target-device, GPU, signing, store, or live-service evidence without actually running it.
- Keep generated artifacts under `production/`, `docs/`, or an explicitly approved output directory. Keep secrets/tokens/private user data out of records. Do not embed this PC's paths in portable configuration; actual installation/environment paths belong only in bounded run evidence and may need redaction before sharing.
- Git history, commits, branches, and pushes remain entirely under the user's Git Desktop workflow. This studio layer does not track or automate Git operations.

## Optional live Unity integrations

Codex does not require MCP or the Unity CLI to use this workflow. Treat them as optional live-Editor control paths. Use Unity CLI for deterministic status, Editor commands, tests, and builds when a supported Unity 6+ Editor is open; use a configured Coplay Unity MCP server for richer scene, prefab, component, and asset operations. Use exactly one writer at a time, confirm the project path and active scene, and respect `production/.editor-writer.lock`. If neither live path is available, use `tools/unity/` or carefully scoped source edits. See `docs/unity-mcp.md`.

## Studio entry point

Use `$game-studio` for `start`, `status`, `next`, adoption, stage detection, gate checks, and stage transitions. Use the domain skills for bounded work:

Always perform `$game-foundation setup-engine` on first setup and after an engine/integration change. Record real project facts and current-release lookup results, including unknowns. Do not inspect another machine as a proxy for this project.

`$game-vision`, `$game-design`, `$game-foundation`, `$game-prototype`, `$game-production`, `$game-develop`, `$game-assets`, `$game-experience`, `$game-quality`, `$game-optimize`, `$game-release`, `$game-live`.
