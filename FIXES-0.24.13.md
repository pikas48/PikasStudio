# Version 0.24.13 — repair batch P

Status: **verified: 149/149 fresh affected cases, 185 unchanged Unity passes retained after exact identity checks, and 6/6 normal-PATH related cases passed.** Autonomous review/fix cycles continue; actual engine/project rehearsal remains deferred.

## P01 — built-in PowerShell misreads ordinary Unicode delivery names (P2)

The standalone Unreal PowerShell collector read its UTF-8 manifest without an explicit encoding. The same actual disposable delivery containing `Data/地图.txt` passed PowerShell 7 but failed Windows PowerShell 5.1 with a payload-path mismatch and no inventory report. Its old default decoding changed the names before comparison; the payload itself was unchanged.

Manifest input now explicitly uses UTF-8, matching the existing producer, standalone Node reader and report writer. No source, payload or existing report is rewritten. Other helpers supporting PowerShell 5.1 were traced: the signature verifier already sets UTF-8 output, process-owner helpers exchange ASCII process fields, and no other 5.1 JSON file reader was found in the engine templates.

One permanent grouped regression performs real file/collector operations through Node, PowerShell 7 and Windows PowerShell 5.1. It covers Unicode payload filenames, installation/manifest/report paths, environment and user-data JSON fields, input with/without a UTF-8 BOM, changed-payload refusal without report creation, successful restoration and unchanged original manifest bytes. The previously failing consumer probe now passes both PowerShell versions.

## Validation and compatibility

Focused permanent case: **1/1 passed**. Disposable before/after consumer probe: **1/1 passed**, both runtimes now succeed. **149/149 fresh cases** pass: all 99 Unreal workflow, 37 template/session/installer, 12 facts and the release-version-sensitive Unity installer. **185 unchanged Unity passes** retain the fresh O baseline only after complete relevant file-set/hash identity checks; all 334 cases are accounted for, zero failed/skipped/cancelled. **6/6** related collector cases also pass on normal Windows PATH (PowerShell 7.6.9), including built-in Windows PowerShell 5.1. Main runtime is Node 24.22.2/PowerShell 7.6.5. All **165 runtime files** remained unchanged and match final hashes, including rechecking after the interrupted chat resumed. Static checks pass (323 files, 48 JavaScript, 26 PowerShell, 29 JSON/asmdef, 43 TOML, 13 YAML, 13 skills, 145 imports, 145 local links), along with seeded-state validator, inventory/version and whitespace checks. Exact evidence is sealed in `.cache/nonstop-review-2026-11-04/batch-P-0.24.13/`; continuation is in [HARDENING-STATUS.md](HARDENING-STATUS.md).

The regression inventory is 334 cases (186 Unity, 99 Unreal workflow, 37 template/session/installer, 12 Unreal facts). Full Unreal/template/facts suites and the release-version-sensitive Unity installer ran freshly; only unchanged Unity cases reused the fresh 333-case O baseline after exact relevant file-set/hash checks, reported separately. Previous O evidence remains independently sealed in `.cache/nonstop-review-2026-11-04/batch-O-0.24.12/`.

No actual engine/game/signer, actual-project installation, automatic approval/recovery, publishing, spending, external message or Git history operation occurred.
