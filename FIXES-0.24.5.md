# Version 0.24.5 — repair batch H

Status: **verified: 325/325 full-suite and 6/6 normal-PATH related cases passed.** Automatic review/fix rounds continue after this batch. Earlier verified reports remain unchanged.

## H01 — contradictory OS labels can satisfy Windows-only checks (P2)

Unity accepted descriptions such as `Linux (not Windows)` and `macOS / Windows compatibility layer` because it only searched for the word Windows. Both engines accepted explicit negations such as `not Windows` or `non-Windows`. This could admit an unsupported hardware plan or, in Unreal, a contradictory clean-Windows prerequisite declaration.

The independent engine validators now require a Windows label without contradictory OS names or an explicit negation. Native Windows positive controls still pass. Unity's hardware definitions, fresh observations and current plan checks share its existing configuration validator; Unreal's hardware and prerequisite checks share its own OS predicate. This validates declared facts; it does not prove which OS a real machine actually ran.

Two new permanent cases exercise invalid plan rejection, no state writes, fresh Unity hardware proof and native Windows positive controls. Related existing cases check complete hardware coverage, measured hardware identity and clean-install prerequisites; the prerequisite case now includes both a negated-Windows failure and a native-Windows success.

## Existing-plan repair compatibility

An older intact Unreal history may contain a plan field that stricter validation now rejects. `next` distinguishes that semantic plan problem as `repair-plan`. The existing `update-plan` path can accept a fully valid replacement after checking protected history, hashes, task/index/baseline integrity and the current revision. Actual scope/hardware changes still require approval. Normal execution/gates still validate the current plan. Damaged or edited state/history remains a recovery error and cannot use this path to bypass integrity checks. No old record or approval is silently relabelled or reset.

Permanent controls cover approved repair of an older invalid label, missing approval, stale revision, retained journal history and rejection of a tampered state cache. No state schema or new command is introduced.

## Validation

Focused related checks: **6/6 passed**. Final suite: **325/325 passed**, zero failed/skipped/cancelled (185 Unity, 93 Unreal workflow, 35 template/session/installer, 12 Unreal facts). **6/6** related cases also pass on the normal Windows PATH (PowerShell 7.6.9); main suite used Node 24.22.2 and bundled PowerShell 7.6.5. All **164 runtime files** stayed unchanged through testing and match final hashes. Static syntax/configuration/import/link/skill, seeded-state, version/inventory and whitespace checks pass. Exact logs/hashes are retained under `.cache/nonstop-review-2026-11-04/batch-H-0.24.5/`. Current continuation is in [HARDENING-STATUS.md](HARDENING-STATUS.md). Prior verified batch G remains 323/323 and is retained separately under `.cache/nonstop-review-2026-11-03/batch-G-0.24.4/`; it is not presented as verification of these changed files.

Only disposable labelled simulations were used. No actual engine/game/player/hardware/signing/installation, software upgrade, publication, spending, external message or Git history operation occurred. Review-only authorization remains in force.
