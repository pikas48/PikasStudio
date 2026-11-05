# Version 0.24.2 — rehearsal readiness review

Status: **Ready for actual-project rehearsal.** Full final-file verification and both clean broad reviews are complete. This review concerns the reusable template and simulated workflows. It does not certify a real game, installed engine, signing identity or distribution channel.

## Review method and stopping rule

The continuous review started with the eleven D findings from REVIEW-ROUND-4.md. Repairs followed each invariant through its producers, direct/native/CLI entry points and later consumers. Related probes found D12 (collector output could alter its inspected payload), E01 (a local-package link check could be skipped during physical coverage deduplication), and E02 (the direct C# helper accepted named-stream paths). All fourteen findings are repaired. Details and compatibility are in [FIXES-0.24.2.md](FIXES-0.24.2.md). Earlier reports remain historical records.

The stopping rule requires repaired material findings, passing complete checks on the final files, and two broad reviews in different orders with no new material offline defect. It does not promise that further testing can never find another bug. The two final reviews below were performed after E02 with runtime files frozen; their 163-file runtime identity matches the completed test run and final integrity check.

## Final review passes

| Area | Pass A: entry point to later consumer | Pass B: final decision back to original inputs |
| --- | --- | --- |
| Installation and project identity | Inspected versioned inventory, source/destination guards, preview-before-write, update hashes, preserved edits and engine boundaries. | Traced installed hook/helper dependency closure, manifest baselines, backups/conflicts and relocated/short physical roots. |
| Source and package identity | Inspected local package resolution/export, mutable source hashing and the pre-deduplication link guard. | Traced current-candidate checks to actual package bytes, external input admissions and genuine source-change controls. |
| Execution and evidence | Inspected preparation/build/test producers, complete hidden payload lists, pre-run definitions, retained failures and timing. | Traced gate acceptance through receipt integrity, current source/build/target, fixtures, task definitions and original input freshness. |
| Tasks, defects and recovery | Inspected planning/recording, task finish, matching rechecks, retirement revisions and interrupted operations. | Rechecked stale/relabelled plans, task-input change/deletion, immutable completed work, PID reuse and conservative unknown ownership. |
| Signing and delivery | Inspected authorized separate copies, preserved PE payloads, archive/directory inventories and separate installations. | Traced signed launchers, policy identity, complete installed bytes and collector provenance back to the selected candidate. No real signer ran. |
| Completion and publication | Inspected candidate/delivery/policy replacement and exact-retry behavior. | Traced complete/wait and shipment-ready decisions to retained approvals, finish line, actual payloads, channel grants and later failures. |
| Hooks and input handling | Inspected bounded summary readers, labels, malformed/oversized/linked files and CLI dispatch. | Rechecked compact-note write failure signaling, direct C# outputs, named streams, existing outputs and no-write negative controls. |
| Repository and documentation | Checked syntax/configuration/import/link/skill structure, seeded state and version/inventory consistency. | Reconciled test counts, preservation of prior reports, updated-file identity and stated real-rehearsal limits. |

Both final passes found **no additional confirmed material offline defect**. These are broad invariant reviews backed by the permanent suite and recorded probes, not a claim that every possible input or third-party engine behavior was executed. The earlier pass that found E01 and the pass that found E02 are not counted as clean.

## Verification

Final results: **317/317 passed**, zero failed/skipped/cancelled, on Node 24.22.2 and bundled PowerShell 7.6.5. The normal Windows PATH check passed **20/20** affected cases using PowerShell 7.6.9. All 163 non-Markdown repository files were unchanged during the suite and still match the tested hashes. Configuration/syntax/import/link/skill, seeded-state, version/inventory and whitespace checks pass. The six earlier review/repair reports named in the final integrity record are unchanged. See [HARDENING-STATUS.md](HARDENING-STATUS.md). The current suite comprises 181 Unity, 35 template/session/installer, 12 Unreal-facts and 89 Unreal-workflow cases: 317 total. Nineteen new permanent cases were added, and the existing direct C# output case was expanded for E02. The normal Windows PATH confirmation therefore runs 20 affected cases. Test harnesses use disposable labelled simulations; the C# compiler uses API stubs.

Audit records are retained locally under `.cache/hardening-0.24.2-2026-11-03/`. This ignored directory is supporting local evidence, not part of the distributed template. The public repair descriptions and this review do not depend on shipping that cache.

## Next step when the user starts actual-project testing

Use disposable game projects and isolated test data. Keep the existing game/repository untouched until the chosen installer preview and conflicts have been reviewed.

1. **Unity:** choose the actual installed Editor version/pipeline and connection path. Preview the Unity installer, then initialize a disposable project with skills and review its hooks. Record actual setup/profile/budgets. Build a tiny complete start-to-exit loop and meaningful Edit/Play Mode tests. With the Editor closed, run the installed `tools/unity/verify-project.ps1` with the actual Editor executable. Retain real import/compile logs, BuildReport, both NUnit reports, source identity and candidate ID. A stub compilation does not establish actual Unity API compatibility. Continue through the installed [Unity rehearsal checklist](assets/unity-project-template/docs/rehearsal.md).
2. **Unreal:** use separate Blueprint and C++/hybrid disposable projects. Preview installation, record actual installed engine/compiler/SDK/plugins, explicitly initialize/adopt records, and configure the native adapters from actual installed tool help. Cold-build applicable native code, run named Automation tests and produce a real Win64 Game Shipping package. Review actual cook inputs, maps, cultures, bootstrap/nested runtime files and full-input admissions. Continue through the installed [Unreal rehearsal checklist](assets/unreal-project-template/docs/rehearsal.md).
3. **Both engines:** play the exact built candidate from launch through ending/retry and clean exit; collect human feedback and actual hardware/performance results. Exercise selected save/update/recovery, language, accessibility, online and purchase scenarios only in approved environments. Verify ZIP and directory delivery separately, then install on a separate clean Windows baseline as a normal user with isolated data. Check prerequisites and full installed inventory before the player observation.
4. **Failure rehearsal:** on copies, interrupt a run, introduce a source/fixture/definition/payload change, add a failure after a pass and damage retained proof. Confirm readiness stops and approved recovery preserves originals and requires new matching proof. Exercise installer update conflicts and completed-release reopening without publishing.
5. **Only when separately authorized:** rehearse actual certificate/trust and signing, private/staging publication and customer download for every chosen channel. Accounts, stores, real players, certificates and production data are not authorized by this template review.

Remaining uncertainty specifically concerns actual engine APIs/report formats, custom build/cook/dependency behavior, game quality, physical hardware, clean Windows prerequisites, human observations, real trust/certificates and distribution. Further mock review cannot supply those observations. No actual engine/player/signer, software installation, publication, Git commit/push or external messaging occurred during this repair cycle.
