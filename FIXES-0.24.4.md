# Version 0.24.4 — repair batch G

Status: **verified: 323/323 full-suite and 5/5 related normal-PATH cases passed.** Autonomous review/fix cycles remain active after this batch. Earlier reports remain historical and unchanged.

## G01 — stale Unity migration can erase newer progress (P2)

Migration read legacy state before taking the writer lock, then directly replaced the state with a new schema-3 record. A delayed process could therefore overwrite another completed migration and a newer valid decision. A disposable deterministic interleaving reproduced revision 1 and one decision being replaced by revision 0 with no decisions.

Migration now rechecks the complete semantic state under the writer lock before making a backup or replacement. Changed/deleted records require rereading. Equivalent formatting/BOM changes do not create false conflicts. A permanent test exercises a second migration with subsequent progress, a same-revision legacy update, deletion, formatting-only changes, backup counts, lock release, valid normal migration and schema-3 idempotence.

## G02 — interrupted Unreal signing operations can misidentify reused PIDs (P2)

The signature-verification and signed-copy-seal operations recorded the already-running parent's PID and start time, but not the acquisition field read by the ownership checker. After a restart/PID reuse, the checker treated the unrelated process as the original owner and blocked recovery despite having enough timing information. Native Windows probes demonstrated that the same old timestamp returned live as `started_at` but dead as an explicit acquisition time.

Both producers now retain `pid_recorded_at`. The checker also accepts the historical `started_at` specifically for these two actions, whose parent already existed at that time. It does not infer child-engine ownership from generic pre-spawn start times. Permanent controls cover genuine versus reused PIDs, malformed time, explicit acquisition precedence and actual Windows inspection; the existing full simulated signing lifecycle also checks both producers record matching acquisition/start times. No signer or engine ran.

## Validation and compatibility

Focused G01: 1/1. G02 plus producer lifecycle: 2/2. Before/after probes and exact results are retained under `.cache/nonstop-review-2026-11-03/`. The final full suite passes **323/323** cases: 184 Unity, 92 Unreal workflow, 35 template/session and 12 Unreal facts, zero failed/skipped/cancelled. The five related cases also pass on the normal Windows PATH (PowerShell 7.6.9); the main suite used Node 24.22.2 and bundled PowerShell 7.6.5. All 164 runtime files were unchanged through testing and match the final check. Static syntax/configuration/import/link/skill, seeded-state, inventory/version and whitespace checks pass. Exact logs/hashes are preserved in `.cache/nonstop-review-2026-11-03/batch-G-0.24.4/`. Earlier reports remain unchanged. This verified batch does not stop the active autonomous reviews.

No schema migration is added. Ordinary legacy migration and current process ownership retain their behavior; stale work now fails before writes. Existing signing records remain history and can use their valid parent start time for approved recovery. Unknown child-process records still need conservative inspection. Actual recovery in a game project continues to require its existing approval steps. This template repair authorizes no engine/game/signing/installation/publication or Git history operation.
