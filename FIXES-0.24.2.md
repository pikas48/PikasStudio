# Version 0.24.2 hardening repairs

Status: **verified 0.24.2 repair release; ready for actual-project rehearsal.** Final full-suite verification and two broad clean passes are complete. This release addresses D01–D11 from [REVIEW-ROUND-4.md](REVIEW-ROUND-4.md), plus the related output-isolation finding D12 and follow-up regressions E01/E02. Earlier fixes and historical reports remain preserved. The current continuous objective and exact next step are tracked in [HARDENING-STATUS.md](HARDENING-STATUS.md).

| Finding | Repair | Regression coverage |
| --- | --- | --- |
| D01 | Native Unreal descriptor-looking entries form a boundary even when nonregular. | Parent state/journal unchanged on a directory marker; ordinary nested folder and ambiguous descriptor controls. |
| D02 | Creation revision binds an observation to post-retirement revalidation. Recovery stability is reserved and recorded during in-flight drift. | Exact old report, relabelled old plan, new matching recheck and actual managed retirement during execution. |
| D03 | Task input/semantic and original-fixture freshness are checked again by milestone and defect consumption. | Completed-task file change/deletion, exact restoration, defect resolution and a fresh follow-up task. |
| D04 | Completed candidate/delivery/policy replacement needs approved reopening; identical retries remain harmless. Approved terminal retirement reopens concept and next checks retained completion prerequisites. | Full simulated completed lifecycle, changed payload, new delivery/candidate, policy changes, legacy incomplete terminal state and authorized retirement. |
| D05 | Local-package source coverage compares consistent physical roots. | Equivalent short/expanded project hashes and fresh receipts, plus a genuine source-change negative control. |
| D06 | Native build output uses complete hidden-aware collection; fresh build and size validation use the actual complete payload. | Hidden file and hidden directory, actual size budget, positive larger budget, unlisted/duplicate payload entries and readable historical proof. |
| D07 | Independent Unity process-owner helper compares acquisition and actual Windows creation times. | Original live writer, recycled PID, missing process, unknown/malformed inspection and approved recovery backups. |
| D08 | Standalone Node output accepts equivalent short paths while separately rejecting actual linked parents. | Short/expanded fresh files, existing-output rejection and junction parents on Node and both PowerShell runtimes. |
| D09 | Plugin and installed hooks share a bounded summary/read contract. | Bounded sanitized labels, invalid state, oversized/hardlinked files and preservation of existing PreCompact notes. |
| D10 | Standalone outputs reject NTFS alternate streams before writes. | Node, PowerShell 7 and Windows PowerShell 5.1 rejection plus normal-output and unchanged-base-file controls. |
| D11 | Unreal CLI tables require own command keys and the entry point emits one structured result. | Inherited and ordinary unknown commands for studio/signing/delivery, plus valid status. |
| D12 | Standalone report paths stay outside every inspected player/delivery payload. | Node/PowerShell reports cannot add a file to the candidate, delivery player or installation; those payloads remain valid afterwards. |
| E01 | Mutable package link guards run before physical coverage deduplication and export acceptance. | Retargetable package aliases are rejected; regular project aliases and short/expanded identities still work. |
| E02 | Direct C# report/build output guards explicitly reject Windows named streams and control characters. | Expanded existing compiled-stub test exercises direct exports and build paths, normal writes, existing-report preservation and rejection before directory creation. |

D12 was confirmed before its fix using disposable R408: Node wrote an inventory inside the inspected installation, and PowerShell wrote one inside the sealed candidate. Both returned success and made the inspected payload fail its next exact-inventory check. The before-fix probe is retained under `.cache/hardening-0.24.2-2026-11-03/extra-probes.log`. This extends the output-path contract rather than adding a new product feature.

## Validation status

The full permanent suite passes **317/317** cases: 181 Unity, 35 template/session/installer, 12 Unreal-facts and 89 Unreal-workflow cases. No cases failed, skipped or cancelled. Node 24.22.2 and bundled PowerShell 7.6.5 were used. All 163 non-Markdown repository files stayed unchanged through the suite and match the final integrity check.

There are 19 new permanent cases (8 Unity, 11 Unreal), plus the expanded existing direct C# output case for E02. Those 20 affected cases also pass through the normal Windows PATH with PowerShell 7.6.9. Static checks cover 308 repository files, 48 JavaScript and 24 PowerShell scripts, 29 JSON/asmdef, 43 TOML, 13 YAML and 13 skills. Local imports, Markdown links, seeded Unity state, version/inventory and whitespace checks pass. The limited secret-pattern scan found no matches; it is not a guarantee.

The initial 316-case candidate run exposed three compatibility cases, subsequently corrected: a copied hook fixture missing new helper dependencies, an old assertion expecting wait from unbacked completion, and loss of nonzero signaling on blocked PreCompact writes. E01 and E02 were found during follow-up review and repaired before the final run. These unsuccessful/unclean intermediate rounds are retained in the local audit cache and are not represented as final passes. After E02, two broad reviews in different orders found no further confirmed material offline defect. See [the readiness review and real-project steps](REVIEW-READINESS-0.24.2.md).

## Existing-project compatibility

- Update through the normal installer preview/conflict process. No real game was installed or changed by this repair batch.
- After evidence retirement, collect a genuinely new observation plan and run. Old plans lacking creation revisions remain history and cannot satisfy that post-retirement boundary. Preserve sealed records.
- Completed task inputs changing after finish require fresh appropriate proof, normally through a bounded follow-up task. Old completed records remain immutable.
- Reopen a completed release with actual approval before selecting a different candidate, delivery or signing policy. Exact retries do not reset approval. Approved retirement at complete starts concept revalidation because every approval is invalidated.
- Older Unity builds with path-dependent source stamps or incomplete player lists need new matching build/verification for fresh certification. Old reports stay historical; they are not silently relabelled.
- Save standalone collector reports in an existing regular report directory outside the inspected payloads. Short Windows names are accepted; linked parents, named streams and existing outputs are refused.
- New Unity helpers are engine-local and included in the generated release inventory. Unreal still installs independently and its portable collectors remain standalone.

## Rehearsal boundary

All engine/signing/player/human observations here are labelled simulations in disposable projects. Actual Unity/Unreal compilation/cooking, player behavior, target hardware, real human feedback, clean Windows prerequisites, signing trust and customer distribution need real-project rehearsal. No commit, push, actual signer, engine run or publication occurred.
