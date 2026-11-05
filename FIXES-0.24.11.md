# Version 0.24.11 — repair batch N

Status: **verified: 52/52 fresh affected cases, 279 unchanged engine passes retained after exact identity checks, and 2/2 normal-PATH affected hook cases passed.** Autonomous review/fix cycles continue; actual engine/project rehearsal remains deferred.

## N01 — valid BOM-prefixed Unity state triggers a false post-change warning (P3)

Unity's common state reader accepts UTF-8 JSON with a leading byte-order mark, but the advisory post-change hook parsed the raw text directly. It therefore labelled the same schema-valid state as invalid JSON. A disposable before-fix probe showed zero schema errors alongside this false warning.

The hook now strips the leading mark before parsing, matching the established reader. It remains read-only and continues warning about truly invalid JSON or unsupported schemas. The change is limited to this low-impact advisory parser; it adds no state migration or approval behavior.

Validation uses before/after disposable smoke controls for marked/plain valid state, malformed JSON and unsupported schema, plus existing affected hook/installer cases. No permanent test is added solely to mirror the one-line parser correction. **52/52 fresh cases** pass: all 37 template/session/installer, 12 Unreal facts and three affected Unity hook/installer cases. **279 unchanged engine passes** (182 Unity, 97 Unreal workflow) are retained only after complete relevant file-set/hash checks; the modified hook is excluded from reuse and its existing consumers executed freshly. All 331 cases are accounted for, zero failed/skipped/cancelled. **2/2** normal Windows PATH hook cases pass (PowerShell 7.6.9); main runtime is Node 24.22.2/PowerShell 7.6.5. All **165 runtime files** remained unchanged and match final hashes. Static checks pass (321 files, 48 JavaScript, 26 PowerShell, 29 JSON/asmdef, 43 TOML, 13 YAML, 13 skills, 144 imports, 137 local links), as do seeded state, inventory/version and whitespace checks. Exact evidence is sealed in `.cache/nonstop-review-2026-11-04/batch-N-0.24.11/`; current continuation is in [HARDENING-STATUS.md](HARDENING-STATUS.md).

The regression inventory remains 331 cases. Changed hook consumers and current-version installers run freshly; other results are reused only after relevant file-set/hash checks, with the changed hook explicitly excluded from reuse and covered by fresh execution. Previous verified M evidence remains in `.cache/nonstop-review-2026-11-04/batch-M-0.24.10/`.

No actual engine/game/signer, actual-project installation, publication, spending, external messaging or Git history operation occurred.
