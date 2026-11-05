# Continuous review cycles — verified 0.24.3

**Result: ready for actual-project rehearsal; that rehearsal remains deferred.** The user clarified that the requested work was review/fix cycles. This continuation used disposable file/process/engine simulations only. No real engine, game, signer, installation, publication or Git history operation was performed. The hourly automation remains paused.

## Findings and repairs

| Finding | Before the repair | Final behavior and evidence |
| --- | --- | --- |
| F01 — P2, ZIP metadata/hierarchy | Inspectors could accept expected player file hashes while ignoring directories that made extraction fail. Unity accepted exact file/directory collisions; both engines accepted descendant directory collisions, nonempty directories and trailing-dot aliases of a player file. | Independent inspectors track files and explicit/implicit directories case-insensitively, reject directory data and trailing-dot segments. Permanent consumer tests exercise both entry orders and case differences. Valid leading-dot/empty directories actually extract with matching player hashes. Rejected proof leaves saved state unchanged. |
| F02 — P2, hardlink isolation | Unreal's Node/portable PowerShell inventory accepted hardlinked payloads in different physical folders. Unity's main inventory rejected them, but its separate later validation walkers did not, so same-byte links introduced after inspection could still pass. | Unreal rejects hardlinks in its shared inventory and portable walker. Unity reuses its complete payload helper for actual directory delivery and current installation validation. Permanent tests cover later consumers, candidate/source/delivery/install paths, Node, PowerShell 7 and Windows PowerShell 5.1, no report write on rejection, and restored regular-copy controls. |

See [FIXES-0.24.3.md](FIXES-0.24.3.md) for compatibility. Neither fix changes the state schema or imports another engine's runtime. The version was bumped once for this repair batch, not for each internal cycle.

## Review coverage after the final repair

| Area | Broad pass A — producers forward to consumers | Broad pass B — final decisions back to inputs |
| --- | --- | --- |
| Archives and payloads | Raw ZIP entries, path identity/ancestry, directory data, file streams and inventory comparison; positive extraction controls. | Selected archive/directory identity, current installed bytes and complete payload/link guards traced back through inspectors and creators. |
| Source/packages/ownership | Project/physical roots, mutable package coverage, source fingerprints, resolved inputs and ownership snapshots. | Stale/candidate-bound proof, current original files, package identity and historical/fresh distinctions. |
| Execution/evidence | Managed preparation/build/test producers, actual report identity, pre-run definitions and retained attempts. | Gate consumption, later failures/rechecks, source/build/target binding, original fixtures and task definitions. |
| Recovery/tasks/defects | Writer identity, interrupted operations, immutable records, task finish and exact defect rechecks. | Fresh post-retirement plans, current revision/history, backups, completed records and renewed proof. |
| Signing/completion | Separate signed-copy inventories, authorized selection and payload stability. | Completion/wait, candidate/delivery/policy replacement, identical retries, finish line and publication grants. |
| Installation/hooks/CLI | Versioned install preflight, paths, copies, preserved conflicts, bounded context and own-command dispatch. | Installed dependency closure, update baselines, linked/oversized state, output guards and permission boundaries. |
| Repository/docs | Runtime/configuration syntax, imports, skills, seeded state, version and inventory. | Final tested-file identity, preservation of historical reports, exact result counts and rehearsal-only limits. |

Both post-repair passes found **no additional confirmed material offline defect**, with all 164 runtime file identities unchanged across the reviews and matching the final test run. The earlier passes that found F02 or expanded F01 are not counted as clean. This is a finite broad review backed by regression tests, not proof of zero bugs or an exhaustive execution of every possible input.

## Exact validation

- **321/321 full-suite cases passed**, zero failed/skipped/cancelled: 183 Unity, 35 template/session/installer, 12 Unreal facts and 91 Unreal workflow. Node 24.22.2, bundled PowerShell 7.6.5.
- **7/7 related cases passed on the normal Windows PATH**, PowerShell 7.6.9. This includes all four new top-level regression cases plus three existing archive/delivery cases. Built-in PowerShell 5.1 is exercised inside the hardlink collector regression.
- All **164 non-Markdown repository files** stayed unchanged during final testing and match the final integrity check. Compared with verified 0.24.2, only ten intended existing runtime/metadata/test files changed, plus one new test-only fixture helper.
- Static review covers **311 repository files**, including 48 JavaScript, 25 PowerShell, 29 JSON/asmdef, 43 TOML, 13 YAML and 13 skills. All 142 local imports, local Markdown links, seeded-state, complete template/skill inventory, version consistency and whitespace checks pass. The limited secret-pattern scan found no matches.
- Eight prior review/repair reports remain byte-for-byte unchanged, including the complete 0.24.2 repair/readiness reports. User changes and earlier repairs are preserved; no commit/push/branch was made.

The intermediate 319-case and initial 321-case runs passed but preceded later material fixes; they are preserved separately and are not presented as final-file verification. One expanded test-helper run failed because its empty byte array was incorrectly unrolled by PowerShell; that test-only issue was fixed before the passing focused and final results. Archive probes for reserved names, a question mark and trailing space actually extracted on this .NET runtime and were not promoted to findings or used to invent new restrictions.

Local supporting records are in `.cache/review-continuation-2026-11-03/`: before-fix probes, focused logs, intermediate run directories, final `test-summary.json`, `normal-runtime-summary.json`, `tested-file-hashes.json`, `static-review.json`, both review start/finish identities and `final-integrity.json`. The cache is ignored and is not part of the distributed template.

## Stop point and remaining work

No confirmed material offline blocker remains within the reviewed scope. Further simulated review cannot establish actual installed engine API/report compatibility, custom build/cook behavior, gameplay quality, human feedback, physical hardware/performance, clean Windows prerequisites, certificate trust or real customer distribution. Those need an explicitly started actual-project rehearsal.

When the user chooses that step, use disposable Unity and separate Unreal Blueprint/C++ projects, preview installation, build a tiny complete loop, run meaningful actual tests and verify the exact player on an isolated Windows installation. The detailed deferred procedures remain in the [Unity checklist](assets/unity-project-template/docs/rehearsal.md), [Unreal checklist](assets/unreal-project-template/docs/rehearsal.md) and [earlier readiness report](REVIEW-READINESS-0.24.2.md). Signing, accounts, spending and publication need their own authorization. This review does not start them.
