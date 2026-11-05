# PikasStudio: broad-review repairs

Completed locally on 2 November 2026 in `C:/Users/john doe/Desktop/EX/PikasStudio`, against version 0.24.0 plus the earlier local fixes. No commit, push, release, real-game installation, signing or publication was performed.

**All 23 findings B01–B23 are addressed. The final complete regression run passed 278/278 tests, with no failures, skips, cancellations or unfinished cases.** This includes 28 new permanent regression cases. Those same 28 cases also pass through the ordinary Windows user PATH with PowerShell 7.6.9.

These are template/tooling repairs. They do not certify a real game or replace either engine’s documented disposable-project rehearsal. The previous fixes remain in place.

## Changes and evidence

| Finding | Repair | Main implementation | Verification |
| --- | --- | --- | --- |
| B01 | Rehash the complete live installed Unity payload during fresh validation; changed, missing and added files fail. | [assets/unity-project-template/tools/studio/delivery.mjs:70](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/delivery.mjs:70>) | Changed/added/deleted file controls and restored-byte positive control. |
| B02 | Register preparation before launch, retain completed failures, block readiness/next after failure or interruption, and preserve mandatory recovery duties. | [assets/unity-project-template/tools/unity/prepare-unity.ps1:14](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/unity/prepare-unity.ps1:14>) | Nonzero exit, missing/malformed report, timeout, package-import failure, successful retry, interrupted retirement and dependent-receipt retirement. |
| B03 | Reject reserved IDs before mutation and validate the final assembled Unreal report before retaining/indexing it. | [assets/unreal-project-template/tools/unreal/studio-core.mjs:125](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:125>) | Reserved extra check is rejected with unchanged state and journal. |
| B04 | Reject multiply hardlinked project files and installer destinations before append/overwrite operations. | [assets/unity-project-template/tools/studio/paths.mjs:14](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/paths.mjs:14>) | Audit hook and both installers preserve disposable external aliases. Unreal bounded paths and Unity native output guards also reject hardlinks. |
| B05 | Retain actual candidate/delivery physical roots, compare the claimed standalone source payload, retain source_files, and preserve separation checks after moves. | [assets/unreal-project-template/tools/unreal/player-inventory.mjs:36](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/player-inventory.mjs:36>) | Unrelated source and candidate-as-install fail; an independently installed copy remains valid after moving the project. Built-in PowerShell collector has the same source/provenance guards. |
| B06 | Bind unchanged compile outputs to an earlier successful managed run for the same source/tool/target; otherwise require fresh output. | [assets/unreal-project-template/tools/unreal/run.mjs:109](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/run.mjs:109>) | Changed source plus stale outputs fails; same-source/tool no-op compile passes. |
| B07 | Require complete, duplicate-free expected file coverage in feature/content reports. | [assets/unreal-project-template/tools/unreal/release-checks.mjs:42](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/release-checks.mjs:42>) | A content report omitting a required file is blocked. |
| B08 | Hold an owned writer lease throughout preparation/build/tests; the combined verifier borrows one owner across all phases and releases in finally. | [assets/unity-project-template/tools/unity/verify-project.ps1:18](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/unity/verify-project.ps1:18>) | Same lease observed in import, build, Edit Mode and Play Mode. Failure and success both release it. |
| B09 | Parse and validate release metadata/version before copying any project file. | [scripts/install-unity-project.ps1:72](<C:/Users/john doe/Desktop/EX/PikasStudio/scripts/install-unity-project.ps1:72>) | Both malformed-metadata installs fail with unchanged destinations. |
| B10 | Check mandatory engine/template and skill files before an installation can succeed. | [scripts/install-unity-project.ps1:76](<C:/Users/john doe/Desktop/EX/PikasStudio/scripts/install-unity-project.ps1:76>) | Both installers reject empty template bundles before writes. |
| B11 | Require a proposal file for scope grants, bind normalized before/after scope/budgets, and consume the grant atomically with the update. | [assets/unity-project-template/tools/studio/studio.mjs:306](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/studio.mjs:306>) | Missing proposal, mismatched proposal and reused grant fail; the exact approved change succeeds. |
| B12 | Require installation build/target/source identity and inspection timing after the candidate build and before player execution, with rounding slack. | [assets/unity-project-template/tools/studio/delivery.mjs:58](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/delivery.mjs:58>) | Missing, malformed, stale and future inspection timestamps fail. New collector emits all required fields. |
| B13 | Require positive player performance values so default zeros cannot satisfy budgets. | [assets/unity-project-template/tools/studio/evidence.mjs:113](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/evidence.mjs:113>) | Zero frame time, memory, size and startup values are rejected. |
| B14 | Require current selected candidate identity when completing runtime-verified tasks. | [assets/unreal-project-template/tools/unreal/studio-core.mjs:325](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:325>) | Evidence from a different Development/Shipping candidate cannot finish the task. |
| B15 | Prevent repeat finish-task from replacing a done task’s evidence. | [assets/unreal-project-template/tools/unreal/studio-core.mjs:321](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:321>) | Second completion fails and the original completed evidence remains unchanged. |
| B16 | Check current verification-definition identity during defect rechecks. | [assets/unreal-project-template/tools/unreal/studio-core.mjs:368](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:368>) | Adding a required fixture invalidates an old bug-resolution receipt. |
| B17 | Add ownership coverage for otherwise uncovered admitted inputs, including local additional roots. | [assets/unreal-project-template/tools/unreal/release-checks.mjs:13](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/release-checks.mjs:13>) | A declared ThirdParty source file appears in a required ownership group. |
| B18 | Require consistent Windows OS descriptions for hardware plans/observations and clean baselines. | [assets/unreal-project-template/tools/unreal/contract.mjs:8](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/contract.mjs:8>) | Linux hardware plan is rejected without state changes; contradictory CleanWindows evidence is blocked. |
| B19 | Normalize project-root paths consistently before resolving local integration dependencies. | [assets/unity-project-template/tools/unity/check-integrations.ps1:5](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/unity/check-integrations.ps1:5>) | The same project-local MCP package version is found through short and expanded Windows roots. |
| B20 | Treat descriptor-looking names as boundaries and reject linked/nonregular descriptors before ancestor fallback. | [assets/unity-project-template/tools/studio/project-root.mjs:11](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/project-root.mjs:11>) | A nested junction descriptor causes rejection and no ancestor snapshot write. |
| B21 | Check complete bounded x64 PE/COFF/optional/section headers and executable characteristics. | [assets/unreal-project-template/tools/unreal/pe-payload.mjs:9](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/pe-payload.mjs:9>) | Truncated 70-byte image fails; valid-shaped simulated runtime products still pass the engine suites. |
| B22 | Use own-property checks for schema fields and required properties. | [assets/unity-project-template/tools/studio/lib.mjs:55](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/lib.mjs:55>) | constructor, toString, __proto__, normal unknown fields and inherited required fields are rejected. |
| B23 | Validate the Unity summary’s basic contract, bound/sanitize labels, and mark context unverified with a verification next step. | [scripts/session-context.mjs:65](<C:/Users/john doe/Desktop/EX/PikasStudio/scripts/session-context.mjs:65>) | Malformed stage is not echoed; valid long/multiline labels remain bounded and single-line. |

## Final verification

| Suite | Passed |
| --- | ---: |
| Unity | 167 |
| Template / installer / session | 33 |
| Unreal project facts | 12 |
| Unreal workflow | 66 |
| Total | **278** |

Unity was partitioned into three non-overlapping sets of exact test names; every Unity test ran once. The other three suites ran in full. The final runner verified that all 154 non-Markdown repository files it captured stayed unchanged during the tests. The final full run used Node v24.22.2 and PowerShell 7.6.5. The separate normal-PATH run used Node v24.22.2 and PowerShell 7.6.9.

Static checks also pass: 28 JSON/assembly definitions, 43 TOML files, 13 YAML files, 41 JavaScript modules, 23 PowerShell scripts, all 13 skill definitions and 41 role files. All 124 relative JavaScript imports and the current relative documentation links resolve. The seeded Unity state validates. Git whitespace checks pass. The limited secret-pattern scan found no matches; it is not a comprehensive privacy/security certification.

Logs and machine-readable results are local ignored audit artifacts:

- [.cache/fixes-2026-11-02/test-summary.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/fixes-2026-11-02/test-summary.json>) and the four suite logs in the same directory.
- [.cache/fixes-2026-11-02/normal-runtime-summary.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/fixes-2026-11-02/normal-runtime-summary.json>) and [.cache/fixes-2026-11-02/normal-runtime-regressions.log](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/fixes-2026-11-02/normal-runtime-regressions.log>).
- [.cache/fixes-2026-11-02/static-review.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/fixes-2026-11-02/static-review.json>), [.cache/fixes-2026-11-02/powershell-parse.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/fixes-2026-11-02/powershell-parse.json>) and [.cache/fixes-2026-11-02/final-integrity.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/fixes-2026-11-02/final-integrity.json>).
- [.cache/fixes-2026-11-02/finding-status.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/fixes-2026-11-02/finding-status.json>) maps each reviewed issue to its repair and regression evidence.

The earlier exploratory probes intentionally asserted the defects and remain historical evidence. The new permanent tests assert correct rejection, blocking, preservation and positive controls. Intermediate failed runs were retained separately; they are not counted in the final passing result.

## Existing-project compatibility

- The repository still uses schema 3 for Unity. Scope decisions gain optional proposal-hash/consumed-revision fields; old decisions remain history but cannot serve as new unbound scope grants. Re-read/merge the current state after recording a grant, preserving its decision and revision.
- Native Unity preparation now adds its own pending/completed receipts. Tools must select the intended build/test receipt rather than assuming the first evidence entry is a build or test. Failed/interrupted preparation is a blocking duty until a successful retry. Approved retirement preserves dependent history and requires a fresh preparation.
- Fresh Unity installation checks need newly collected build/target/source/timestamp fields. Fresh Unreal portable checks need newly packaged source/delivery provenance and newly inspected source_files. Preserve sealed old receipts and collect new proof rather than editing history.
- Multiply hardlinked project/destination files now fail the guards. Review the linked file and give the project an independent copy before retrying. The repair does not silently unlink or rewrite the outside alias.
- The Unreal compile reuse rule is conservative: unchanged pre-existing outputs need a prior successful managed source/tool binding. A legitimate installed-engine no-op without that binding may need a fresh rebuild. Real UBT behavior remains a rehearsal item.
- The installer checks mandatory files and metadata before writing; it is not a cryptographic authenticity check for a distributed bundle or a transactional guarantee against every possible disk/I/O failure.
- These changes apply to this template repository. An existing separately installed game needs the normal installer preview/update and conflict review to receive them; populated game records are preserved. No installed game was silently updated.

The operating contracts were updated in [assets/unity-project-template/docs/studio-operations.md](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/docs/studio-operations.md>), [assets/unity-project-template/docs/evidence-format.md](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/docs/evidence-format.md>), [assets/unity-project-template/tools/unity/README.md](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/unity/README.md>) and [assets/unreal-project-template/docs/unreal-governance.md](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/docs/unreal-governance.md>).

## Remaining limits

Real Unity/Unreal Editor execution, native compilation/cooking, player launch, target-PC/GPU measurements, clean-Windows prerequisite delivery, human feedback, signing and customer download verification remain unperformed. All engine tools, builds and observations in the automated tests are conspicuously labelled simulations in disposable projects.

The existing operational limits remain: no checked-in CI workflow, conservative full-input hashing costs, the Unreal state-size bound, manual discovery of custom build/cook inputs, real rights review and channel-specific transformed-payload adapters. These were not the 23 code defects in this repair batch and were not represented as solved.

The Windows junction-descriptor counterexample is covered; a true file-symlink case could not be exercised under this account’s permission level. The guard rejects that file type by the same boundary check, but no dynamic file-symlink result is claimed.

The earlier detailed review remains at [BROAD-REVIEW.md](<C:/Users/john doe/Desktop/EX/PikasStudio/BROAD-REVIEW.md>) as a record of the pre-repair behavior. The final results above supersede its “unfixed” status, not its documented reproduction history.
