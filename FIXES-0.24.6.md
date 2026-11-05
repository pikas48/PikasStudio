# Version 0.24.6 — repair batch I

Status: **verified: 326/326 full-suite and 5/5 normal-PATH related cases passed.** Review/fix rounds continue afterward; actual project/engine testing remains deferred.

## I01 — caught record I/O failures poison later history reads (P2)

Fresh records were created directly at their final path before writing and syncing. If a handled write or sync error occurred, an incomplete/uncommitted next journal event could remain while the state cache stayed unchanged. Subsequent reads failed on partial JSON or a cache/head mismatch even after the simulated I/O fault ended. The before-fix disposable probe reproduced both cases.

On a caught write/sync error, the fresh-record helper now removes only the path still referring to its own open file, using exact BigInt device/inode identity. It preserves pre-existing paths and unrelated replacements. If cleanup cannot be performed safely, it reports the problem rather than deleting an unverified file. A failed first event removes only the empty newly created history directory so initialization can retry; nonempty history remains intact.

The event publication and state-cache replacement phases remain distinct. After successful write/sync of a journal event, a later cache replacement failure retains that committed head; approved recovery still restores the exact latest event instead of rolling back.

## Regression coverage

One permanent grouped case exercises partial write, sync failure, original state/history preservation, lock release, successful retry, failed-first-initialization retry, unrelated replacement preservation, existing-file refusal and recovery after a committed event's cache replacement fails. It uses actual filesystem operations on disposable fixtures with deterministic injected errors. The first harness run missed an initialization path because of short/physical Windows aliases; the fixture interceptor was corrected and the regression passes. Before/after probes show current history remains readable after both caught failures.

## Validation and compatibility

Focused I01: **1/1 passed**. Full suite: **326/326 passed**, zero failed/skipped/cancelled (185 Unity, 94 Unreal workflow, 35 template/session/installer, 12 Unreal facts). **5/5** related cases pass through the normal Windows PATH (PowerShell 7.6.9); main suite used Node 24.22.2 and bundled PowerShell 7.6.5. All **164 runtime files** stayed unchanged during testing and match final hashes. Static syntax/configuration/import/link/skill checks, seeded state, inventory/version and whitespace checks pass. Exact evidence is retained under `.cache/nonstop-review-2026-11-04/batch-I-0.24.6/`. Current continuation is in [HARDENING-STATUS.md](HARDENING-STATUS.md). Prior verified batch H remains separately retained at 325/325 and 6/6 normal-PATH cases under `.cache/nonstop-review-2026-11-04/batch-H-0.24.5/`.

No state/history schema migration or truncation of existing history is added. Previously damaged/partial history still requires inspection and the existing approved recovery process; the repair prevents newly caught write/sync failures from leaving an authoritative-path fragment. It does not certify behavior under abrupt power loss, a killed process, filesystem corruption or unavailable storage. No actual engine/game/signer, installation, publishing, spending, external messaging or Git history operation occurred.
