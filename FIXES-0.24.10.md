# Version 0.24.10 — repair batch M

Status: **verified: 50/50 fresh affected cases, 281 unchanged engine passes retained after exact identity checks, and 8/8 normal-PATH related cases passed.** Autonomous review/fix cycles continue; actual engine/project rehearsal remains deferred.

## M01 — missing Unreal state cache resumes stale Markdown despite retained history (P2)

The plugin session hook chose the legacy Markdown summary whenever the structured Unreal state file was absent. If the state cache disappeared while protected history remained, the core workflow correctly required record recovery, but the hook instead displayed stale stage/next-action notes and pointed toward initialization/adoption. A disposable project with real initialized history and a deliberately removed cache reproduced this disagreement. The core initialization guard already prevented overwriting the history; the defect was incorrect resume context and recovery direction.

The hook now recognizes the history path as evidence that this is not fresh initialization. If the structured cache is missing, it directs the session to the existing recovery-plan/inspection procedure and excludes Markdown as active progress. The hook remains read-only and performs no recovery or approval. A genuinely fresh project without structured records/history retains its existing onboarding/manual-context behavior. A history-path marker does not certify valid journal contents.

One new grouped regression initializes real disposable records, removes only the cache, checks root/nested-folder and missing-Markdown resumes, verifies exact read-only behavior, and confirms the approved simulated exact-head recovery restores normal structured summaries while preserving the original event. Empty and non-directory history markers also stop fallback. Three adjacent structured-state/corruption/link tests pass with it.

## Validation and boundaries

Focused: **4/4 passed**; before/after probes agree with the core recovery requirement. **50/50 fresh cases** pass: all 37 template/session/installer, all 12 Unreal facts and the version-sensitive Unity installer. **281 unchanged engine passes** (184 Unity, 97 Unreal workflow) are retained from sealed J/K/L only after complete relevant file-set/hash identity checks. All 331 cases are accounted for, zero failed/skipped/cancelled. **8/8** related hook cases pass on normal Windows PATH (PowerShell 7.6.9); main runtime is Node 24.22.2/PowerShell 7.6.5. All **165 runtime files** remained unchanged and match final hashes. Static checks pass (320 files, 48 JavaScript, 26 PowerShell, 29 JSON/asmdef, 43 TOML, 13 YAML, 13 skills, 144 imports, 133 local links), as do seeded state, inventory/version and whitespace checks. Exact evidence is sealed under `.cache/nonstop-review-2026-11-04/batch-M-0.24.10/`; current continuation is in [HARDENING-STATUS.md](HARDENING-STATUS.md).

There are 331 cases: 185 Unity, 97 Unreal workflow, 37 template/session/installer and 12 Unreal facts. Changed hook/installer/version consumers ran freshly; unchanged engine results were reused only after complete relevant file-set/hash identity checks. Previous verified L evidence remains sealed in `.cache/nonstop-review-2026-11-04/batch-L-0.24.9/`.

No game-state migration, history rewrite, automatic recovery, installation, actual engine/game/signer execution, publication, spending, external message or Git history operation is added.
