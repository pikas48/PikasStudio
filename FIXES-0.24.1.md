# Version 0.24.1 repair report

Repair date: 3 November 2026. This local batch addresses all 14 findings C01–C14 in [REVIEW-ROUND-3.md](REVIEW-ROUND-3.md), preserving the earlier repair batches. The package version is **0.24.1**. All **298/298** regression cases pass, including 20 new cases. Those 20 also pass through the normal Windows PATH. Static/configuration/import/link and bundle-inventory checks pass.

## Repairs and regression coverage

| Finding | Change | Permanent checks |
| --- | --- | --- |
| C01 — stored record size | Serialize Unreal state and history events once, measure the exact UTF-8 bytes that will be stored, and reject over-limit records before journal/cache writes. State replacement uses the already checked bytes. | Oversized valid task queue leaves state/history unchanged; immediately below/at/above the 2 MiB limit; 8 MiB history-event limit; approved recovery from an oversized cache using a valid supported history head. |
| C02 — managed task completion | Managed compile, Automation and package operations accept `--task-id`; the signing sealer also accepts it. Preplanning validates the current actionable task, verification kind/checks, stage and dependencies. The same task identity is retained in the result. | Successful compile, Automation, package and signing task completion; wrong/missing task identities fail without transferring proof to another task. |
| C03 — actual player size | Unity performance validation independently totals the actual files retained for the candidate and compares them with the approved build-size budget. Positive reported performance numbers are still required. | A companion data file makes the actual player exceed the budget even when the reported number claims compliance; a genuinely under-budget candidate passes. |
| C04 — verification input freshness | Unreal task completion reloads the retained observation plan and checks its original verification inputs. A matching task ID/source hash alone is insufficient. | Changing a declared save fixture blocks completion; restoring the exact bytes restores eligibility. |
| C05 — task objective binding | Preplanning hashes the task outcome, stop condition, stage, concrete file inputs, allowed paths, dependencies and verification contract. Recording checks stability again; finishing requires the current semantic hash. Owner, priority and administrative notes are excluded deliberately. | Changed outcome/stop condition invalidates old proof; fresh proof accepts administrative edits; a task edit during observation records a failed stability check and a fresh explicit retry resolves it. |
| C06 — complete bundles | Both installers require the full versioned engine/skill file inventory before copying project files. A deterministic maintenance script generates/checks the checked-in inventory. | Removing a secondary module or native helper from either copied bundle fails with the destination unchanged; plugin, README, inventory and installed manifest versions agree. |
| C07 — physical package paths | Unity resolves both local-package paths to their physical Windows identities before comparison. | Short and expanded paths to the same package pass; a genuinely different folder fails. |
| C08 — completed-release edits | A completed Unreal workflow rejects a governing plan change until it is explicitly reopened with approval. An identical no-op plan remains allowed. | Complete simulated release rejects a material edit without state/history changes; an approved reopen permits it and requires renewed review. |
| C09 — signed launcher consistency | Signing preparation, sealed candidate and delivery retain the approved launch entry point. Installation validation and both standalone collectors require that same entry point. | A default unsigned bootstrap cannot replace the approved signed inner runtime; the approved direct runtime works; a forged installation entry point fails; the native collector refuses the wrong launcher before output. |
| C10 — signing verification stability | After per-file verification, the sealer compares the complete signed and original payload inventories again. A change records a failed signing attempt and prevents derivative selection. Successful sealing retains the inventory actually checked. | A later verifier changing an earlier file fails; restoring stable bytes and performing an explicit matching retry succeeds and clears the blocking duty. |
| C11 — Unity executable structure | Unity independently validates bounded complete x64 PE/COFF, optional headers, sections and executable characteristics. It imports no Unreal helper. Mock players now have a clearly labelled simulated PE structure. | Two-byte/truncated MZ, wrong architecture and out-of-bounds section images fail; a valid-shaped simulated x64 image passes. |
| C12 — calendar dates | Independent UTC helpers for both engines validate calendar components by round trip. Schemas, observed dates, installation/delivery dates, setup/lease/review dates and future defect expiry use them. | Nonexistent dates such as 30 February fail; real leap days and fractional seconds pass; Unreal rejects impossible rights-observation and future-expiry dates. |
| C13 — hook recovery | Project-discovery errors produce bounded, sanitized session context with a recovery instruction. Descriptor boundaries still prevent ancestor fallback. | A junction descriptor returns valid bounded hook JSON and does not write to an ancestor project. |
| C14 — alternate streams | Unity Node and native project-path guards reject colons/alternate stream syntax and control characters before writing. Existing containment/link guards remain. | Both snapshot and native path requests reject an NTFS alternate stream; the base file is unchanged and the stream is absent. |

The implementation is concentrated in the engine-local tools, [Unity installer](scripts/install-unity-project.ps1), [Unreal installer](scripts/install-unreal-project.ps1), [session hook](scripts/session-context.mjs), [inventory maintenance script](scripts/update-template-inventory.mjs) and the existing four test suites. The 20 new top-level regression cases include multiple negative and positive controls; signing task completion is included inside the managed-task case.

## Version and bundle maintenance

[Plugin metadata](.codex-plugin/plugin.json), [README](README.md), [Unreal capability matrix](UNREAL-PARITY.md) and the new [release inventory](.codex-plugin/template-files.json) use **0.24.1**. Installer manifests read the validated plugin version. Historical review/release sections retain the versions they actually reviewed.

After adding/removing template or skill files, or changing the package version, run `node scripts/update-template-inventory.mjs`, then `node scripts/update-template-inventory.mjs --check`. The inventory includes hidden files. It establishes completeness, not cryptographic authenticity. Both installers reject a missing/stale-version inventory before project copying.

## Validation

| Suite | Passed |
| --- | ---: |
| Unity | 173 |
| Template / installer / session | 35 |
| Unreal project facts | 12 |
| Unreal workflow | 78 |
| Total | **298** |

Zero failures, skips or cancellations. Twenty new cases are included in that total; those 20 additionally pass through the normal Windows PATH with PowerShell 7.6.9. The full run used Node v24.22.2 and PowerShell 7.6.5. Exact-name Unity partitions assigned every case once; the other suites ran in full. All 159 captured non-Markdown runtime/configuration/test files stayed unchanged during the tests and final audit.

Static checks pass for all 45 JavaScript modules, 23 PowerShell scripts, 29 JSON/assembly definitions, 43 TOML files, 13 YAML files and 13 skill definitions (including 41 engine role definitions). All 134 relative JavaScript imports and current relative documentation links resolve. The seeded Unity state validates, Git whitespace checks pass and the complete 0.24.1 template/skill inventory matches. A limited secret-pattern scan found no matches; this is not an exhaustive security certification.

Ignored local validation artifacts are retained under `.cache/fixes-0.24.1-2026-11-03/`: suite logs, `test-summary.json`, `normal-runtime-summary.json`, `static-review.json`, `powershell-parse.json`, `final-integrity.json` and `finding-status.json`. Earlier exploratory probes assert the old defects and remain historical evidence; they are not counted as correctness regressions. Intermediate targeted runs are separate from the final passing suite. The first full run passed 297/298 cases: one older assertion expected the previous malformed-executable error wording. Only that assertion was updated to the new, more specific diagnostic; its focused recheck passed before the complete suite was rerun. The initial logs are retained in the audit directory under `initial-full-run/`.

## Existing-project compatibility

- Existing game installations receive these changes through the normal installer preview/update and conflict review. This batch changes the template repository; no real game was installed or silently updated.
- Older task-bound Unreal observations without the new semantic task hash remain historical records. Collect new matching observations to finish pending tasks. Preserve sealed old evidence. A task's concrete regular-file inputs are hashed; literal descriptive inputs are bound as text. This is not automatic discovery of every directory/dependency.
- Use `--task-id` on the managed run or signing seal for the intended task. For signing tasks, finish using the returned signing receipt ID, not the separate derivative build receipt.
- Old signed-copy records/candidates lack the required launch-entry-point binding. Reprepare/reseal and recreate delivery/installation evidence with the approved entry point. Do not edit sealed records. Optional unsigned workflows remain supported.
- Reopen a completed workflow with actual approval before changing its governing plan; fresh evidence/approvals may then be required. The repair does not invent approval or silently reopen completion.
- Unity's `build_size_mb` budget is enforced as MiB of the installed candidate files, including companion/data files. It does not claim compressed-download size. Old metrics with a misleading small number no longer waive actual bytes.
- A complete record may contain at most 2 MiB of stored state, with an 8 MiB stored history-event bound. Larger writes are rejected without committing them. Recovery from an oversized cache requires a valid supported history head; this does not automatically repair a genuinely oversized legacy journal head or implement archival.
- UTC timestamps must identify a real calendar time. Malformed old records need reviewed recovery/replacement evidence rather than being accepted as valid dates. Executable screening establishes PE structure, not a runnable game or certificate trust.

Operating guidance was updated in [Unity evidence format](assets/unity-project-template/docs/evidence-format.md) and [Unreal governance](assets/unreal-project-template/docs/unreal-governance.md).

## Remaining verification limits

All engine runners, player packages, signing results and observations used here are labelled simulations in disposable projects. Real Unity/Unreal execution, native build/cook behavior, actual player launch, target hardware performance, clean-Windows prerequisites, certificate trust and customer download verification remain deferred. No real signer or external service was used. No commit, push, publication or package release was performed.

The earlier documented limits remain: custom build/cook inputs still require review/admission; rights/human evidence require real review; full-input hashing and bounded records have operational costs; channel transformations require suitable adapters. This repair batch does not claim to eliminate every possible defect or external integration risk.
