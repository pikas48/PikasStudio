# Version 0.24.14 — repair batch Q

Status: **verified: 236/236 fresh full relevant cases, 99 unchanged Unreal passes retained after exact identity/runtime checks, and 7/7 normal-PATH related cases passed.** Autonomous review/fix cycles continue; actual engine/project rehearsal remains deferred.

## Q01 — writer cleanup removes an unrelated replacement lease (P2)

Unity's protected writer closed its original lock handle and unconditionally removed the lock pathname. If that pathname was replaced during the operation, cleanup deleted the replacement while the original opened file remained elsewhere. A disposable before-fix probe reproduced this unintended deletion.

Cleanup now rechecks the bounded path and exact BigInt device/file identity against the still-open handle. A replaced or missing lease produces an inspection error; the replacement stays unchanged and the original handle closes in all cases. If the action also failed, its error remains the cause of an ownership-change error. Normal release and normal action-error behavior stay supported. This is cleanup ownership validation, not permission to overwrite or remove another writer's lease.

One permanent grouped regression covers healthy release, the original action error, replacement with different or identical record bytes, replacement during a failing action, a missing lease and the actual `record-decision` state transaction. In the transaction case, the state update commits before the injected replacement: cleanup reports lost ownership without rolling back or hiding the saved revision. After the simulated replacement owner releases its lease, an ordinary new update succeeds.

## Validation and compatibility

Focused permanent case: **1/1 passed**. The before/after disposable probe now preserves the replacement and reports ownership drift. **236/236 fresh cases** pass: all 187 Unity, 37 template/session/installer and 12 Unreal facts. **99 unchanged independent Unreal workflow passes** retain verified P only after complete relevant file-set/hash and Node/PowerShell version checks; all 335 cases are accounted for, zero failed/skipped/cancelled. **7/7** normal Windows PATH writer/migration/recovery cases pass (PowerShell 7.6.9); main runtime is Node 24.22.2/PowerShell 7.6.5. All **165 runtime files** remained unchanged and match final hashes. Static checks pass (324 files, 48 JavaScript, 26 PowerShell, 29 JSON/asmdef, 43 TOML, 13 YAML, 13 skills, 145 imports, 149 local links), as do seeded-state validator, inventory/version and whitespace checks. Exact evidence is sealed in `.cache/nonstop-review-2026-11-04/batch-Q-0.24.14/`; continuation is in [HARDENING-STATUS.md](HARDENING-STATUS.md).

The inventory is 335 cases (187 Unity, 99 Unreal workflow, 37 template/session/installer, 12 Unreal facts). The changed shared Unity writer requires the complete Unity suite plus all template/facts consumers to run freshly. Only unchanged independent Unreal workflow results reused the verified P baseline after complete relevant file-set/hash and runtime-version checks. Previous P evidence remains separately sealed in `.cache/nonstop-review-2026-11-04/batch-P-0.24.13/`.

No state schema/lease format migration, prior-history rewrite, automatic recovery/approval, actual engine/game/signer, installation, publication, spending, external message or Git history operation is added. The existing cooperating-writer and approved-recovery rules remain applicable.

The normal-run count validator initially expected six cases, but the D07 prefix selected two relevant recovery/identity tests, producing seven passing child tests and a driver count error. The original script, raw logs and summary are retained; only the expected count was corrected. No product change or repetition of passing cases was needed.
