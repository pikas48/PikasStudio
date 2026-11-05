# Version 0.24.8 — repair batch K

Status: **verified: 145/145 freshly executed cases plus 184 unchanged Unity cases reused from verified 0.24.7; 6/6 normal-PATH related cases pass.** Autonomous review/fix cycles continue; actual engine/project rehearsal remains deferred.

## K01 — capitalization bypasses known-private-path checks in Windows packages (P2)

Unreal package review rejected lowercase `.codex`, `.agents` and `unreal-studio-state.json` but accepted their uppercase or mixed-case equivalents. These names refer to the same Windows locations. A direct domain check and a simulated managed package → directory delivery → recorded package observation reproduced the problem: lowercase was blocked while `.CODEX`, nested `.AgEnTs` and an uppercase state filename passed.

The comparison now treats those private names without regard to capitalization, at exact directory-component or final-filename boundaries. Manifest spelling and original payload bytes stay unchanged. Similar harmless names remain allowed. This targeted check complements the required observed audit for credentials, services and private debugging data; it is not a general secret scanner.

One permanent grouped regression produces actual disposable payloads through the managed simulation, selects directory deliveries, records package reviews and checks later gate matching. Five private-name variants must remain blocked and unresolved; three harmless names must pass this package requirement. Every original manifest retains its exact bytes and filename spelling.

## Validation and boundaries

Validation passes: **145/145 fresh cases** (97 Unreal workflow, 35 template/session/installer, 12 Unreal facts, 1 Unity installer that reads changed release metadata). **184** other Unity results are reused from verified J only after matching the complete Unity tree, test, script-fixture and installer file sets/hashes; all 329 cases are accounted for, with no failed/skipped/cancelled cases. The version-sensitive Unity installer was explicitly rerun. **6/6** related cases also pass on normal Windows PATH (PowerShell 7.6.9). Main runtime is Node 24.22.2/PowerShell 7.6.5; all **164 runtime file identities** remained unchanged and match final hashes. Static checks pass (317 files, 48 JavaScript, 25 PowerShell, 29 JSON/asmdef, 43 TOML, 13 YAML, 13 skills, 142 imports, 125 local links); seeded-state, inventory/version and whitespace checks pass. Evidence is sealed in `.cache/nonstop-review-2026-11-04/batch-K-0.24.8/`; current continuation is in [HARDENING-STATUS.md](HARDENING-STATUS.md). The previous verified 0.24.7 batch has 328/328 full-suite and 5/5 normal-PATH results in `.cache/nonstop-review-2026-11-04/batch-J-0.24.7/`. There are now 329 regression cases: 185 Unity, 97 Unreal workflow, 35 template/session/installer and 12 Unreal facts. Exact identities determine which unchanged results can be reused; reused results are reported separately from newly executed checks.

No publication, installation, engine/game/signer execution, spending, external messaging or Git history action occurred. The engine and payload tests use clearly labelled disposable simulations.
