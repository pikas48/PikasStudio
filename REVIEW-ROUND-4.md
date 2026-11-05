# PikasStudio: fourth broad review round

Review date: 3 November 2026. Repository: `C:/Users/john doe/Desktop/EX/PikasStudio`. Baseline: **0.24.1**, including all local repairs in [FIXES-0.24.1.md](FIXES-0.24.1.md), at unchanged Git HEAD `1f93be6ffce8f92191f6685da3e6bf6e785386d9`. The working tree already contained the previous uncommitted repair batches.

## Assessment

**11 confirmed new findings: 8 P2 and 3 P3. No new P1 was demonstrated.** Each finding has a focused disposable counterexample, including positive or rejection controls where appropriate. The complete existing regression suite passes **298/298** cases. These facts are compatible: the new counterexamples expose coverage gaps that the existing suite does not assert.

The most consequential findings are a wrong-project write through the Unreal resolver, historical proof being accepted as a fresh recovery recheck, milestone approval using changed task inputs, and completed-release state surviving invalidation of its approvals. Unity additionally has a path-dependent source hash, an incomplete native player inventory and a restart-recovery ownership gap. Smaller standalone-output and hook/CLI issues are documented separately.

**Review only:** no implementation, permanent tests, version, configuration, game state or earlier report was edited. This report and ignored local audit/probe artifacts are the only additions from this round. The version remains **0.24.1**. No commit, push, real engine, game, signer, store or external service was used. A battery shutdown interrupted the first regression run; its partial logs were preserved and the full suite was restarted successfully.

## Finding index

P2 means a concrete correctness/reliability repair for the next batch. P3 is narrower validation or robustness work.

| ID | Priority | Finding | Probe |
| --- | --- | --- | --- |
| D01 | P2 | [A nested Unreal descriptor directory can redirect a write into its parent project](#d01) | R401 |
| D02 | P2 | [An old observation can be re-filed as fresh proof after evidence retirement](#d02) | R406 |
| D03 | P2 | [A completed task’s changed file inputs do not invalidate its milestone proof](#d03) | R402 |
| D04 | P2 | [Other release-invalidating operations leave a completed Unreal workflow in wait](#d04) | R404 |
| D05 | P2 | [Equivalent Windows project roots can produce different Unity source hashes](#d05) | U401 |
| D06 | P2 | [The native Unity build inventory omits hidden player files and undercounts size](#d06) | U403 |
| D07 | P2 | [Unity writer-lock recovery cannot distinguish a reused PID after restart](#d07) | U404 |
| D08 | P2 | [The standalone Unreal Node collector rejects a valid shortened output path](#d08) | R403 |
| D09 | P3 | [The installed Unity session hook still trusts malformed, oversized saved labels](#d09) | U402 |
| D10 | P3 | [Unreal standalone report outputs allow NTFS alternate data streams](#d10) | R405 |
| D11 | P3 | [Inherited Unreal CLI command names produce a non-JSON error response](#d11) | R407 |

<a id="d01"></a>

## D01 — P2: A nested Unreal descriptor directory can redirect a write into its parent project

**Locations:** [assets/unreal-project-template/tools/unreal/project-facts.mjs:31](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/project-facts.mjs:31>); [assets/unreal-project-template/tools/unreal/studio.mjs:31](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio.mjs:31>).

**Reproduction and observed result:** Create a disposable initialized Unreal parent, then Nested/Other.uproject as a directory. Invoke the supported set-tasks CLI with --project pointing to Nested and the parent’s actual revision. It returns success, replaces the parent’s task queue and increments the parent revision from 0 to 1. No project was initialized in Nested.

**Impact:** The command can change a different project from the one selected. The native Unreal resolver ignores descriptor-looking directories and searches upward, while the shared startup resolver correctly rejects them. This extends the earlier descriptor-boundary repair to an entry point it did not cover.

**Recommended repair and regressions:** Treat every .uproject-looking entry as a boundary before testing its type. Require exactly one bounded regular descriptor and reject a directory, link or other unsupported entry. Add a native CLI mutation regression proving the parent queue, state and journal stay unchanged on rejection, plus a normal nested-folder control.

**Limits and controls:** The counterexample changes only a disposable parent queue; protected history retains its previous revision. A directory named .uproject is malformed input, but that should produce a boundary error rather than authorize an ancestor write.


<a id="d02"></a>

## D02 — P2: An old observation can be re-filed as fresh proof after evidence retirement

**Locations:** [assets/unreal-project-template/tools/unreal/studio-core.mjs:187](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:187>); [assets/unreal-project-template/tools/unreal/studio-core.mjs:241](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:241>); [assets/unreal-project-template/tools/unreal/studio-core.mjs:335](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:335>).

**Reproduction and observed result:** Record a passing concept observation. More than two seconds later, record a failed concept observation and explicitly retire the failure in the fixture. Concept validation correctly rejects the old pass. Submit the original unchanged passing report again through recordObservation, using its original observation plan, start/finish times and logs. The newly registered receipt immediately makes the concept gate pass. No new observation plan or run was performed.

**Impact:** The post-retirement guard measures receipt filing revision rather than when the evidence was actually observed. Re-filing historical proof can satisfy a recovery duty that explicitly requires fresh rechecks. The older report is still byte-for-byte unchanged, so ordinary artifact and source hashes do not expose this reuse.

**Recommended repair and regressions:** Bind recovery freshness to the observation plan/run itself, not only the new receipt’s registration revision. Retain a revision/time boundary for the recheck obligation and require a genuinely post-recovery plan and execution. Test old report replay, old-plan reuse with a new filing date, and a real newly planned passing observation.

**Limits and controls:** Retirement in the probe is explicitly authorized and originals remain intact. The defect concerns the promised recheck after that approval; it is not an authorization bypass or a claim that all kinds of managed engine receipts can be replayed this way.


<a id="d03"></a>

## D03 — P2: A completed task’s changed file inputs do not invalidate its milestone proof

**Locations:** [assets/unreal-project-template/tools/unreal/studio-core.mjs:82](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:82>); [assets/unreal-project-template/tools/unreal/studio-core.mjs:238](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:238>); [assets/unreal-project-template/tools/unreal/studio-core.mjs:271](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:271>).

**Reproduction and observed result:** Create a concept task with a concrete production/vision-input.txt input and the four required concept checks. Record task-bound proof and finish the task successfully. Change that input’s bytes while preserving its path, task record and ordinary game-source snapshot. gate-check still passes using the old receipt, and approve advances the project to preproduction.

**Impact:** The new task stamp is checked at record/finish time, but milestone matching does not compare it again. Completed task status alone is accepted. A production input is deliberately outside the normal game-source roots, so source freshness does not cover this example. This is a later-consumption gap in the C04/C05 repairs, not a regression of their finish-task checks.

**Recommended repair and regressions:** Revalidate the task’s captured semantic/input stamp whenever task-bound proof is used for a fresh milestone. Preserve the old completed record as history and require appropriate follow-up proof when its inputs change. Cover changed/deleted inputs after finish, exact restoration, harmless administrative changes and independent fresh milestone evidence.

**Limits and controls:** This proves a false concept approval in a disposable workflow. It does not claim a complete release bypass for every input kind; standardized save/Automation fixtures still have their separate original-input freshness guard.


<a id="d04"></a>

## D04 — P2: Other release-invalidating operations leave a completed Unreal workflow in wait

**Locations:** [assets/unreal-project-template/tools/unreal/delivery.mjs:50](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/delivery.mjs:50>); [assets/unreal-project-template/tools/unreal/studio-core.mjs:357](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:357>); [assets/unreal-project-template/tools/unreal/studio-core.mjs:335](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:335>).

**Reproduction and observed result:** Complete the full simulated idea-to-release workflow, including separately authorized customer-path completion. Create/select another verified delivery for the same Shipping candidate. Ship-ready approval is cleared and ready-check is false, but the stage remains complete and next returns wait. Then authorize retirement of an earlier vision receipt: all approvals and the baseline are cleared, yet next still returns wait.

**Impact:** The completed-plan edit guard added for C08 protects updatePlan only. Delivery selection and retirement still invalidate the completed release without reopening it or refusing the mutation. The guide can tell the user work is finished while its own readiness check fails or no approvals remain.

**Recommended repair and regressions:** Apply a consistent completion policy to every operation that invalidates release approvals, including candidate/delivery selection, signing-policy changes and retirement. Refuse the change until an approved reopen, or perform the explicitly authorized reopening with retained history. next must detect invalidated completion before returning wait. Add complete-lifecycle mutation tests for each entry point.

**Limits and controls:** The new delivery and retirement are real-shaped fixture operations; no actual release or publication was changed. The prior updatePlan regression remains green. These are additional mutation paths in the same completion invariant.


<a id="d05"></a>

## D05 — P2: Equivalent Windows project roots can produce different Unity source hashes

**Locations:** [assets/unity-project-template/tools/studio/package-identity.mjs:82](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/package-identity.mjs:82>); [assets/unity-project-template/tools/studio/package-identity.mjs:94](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/package-identity.mjs:94>).

**Reproduction and observed result:** Create a local file: package at Packages/Local/com.example.local and import an export containing its expanded physical resolved_path. Calculate source identity through the project’s actual 8.3 Windows path and through its expanded path. The hashes differ. A build registered through the short root is fresh through that root and reported stale through the expanded root, with identical files.

**Impact:** The package resolver now compares physical paths correctly, but sourceCovered still compares their lexical spellings. It counts an already covered package a second time as ExternalPackages through one alias. Switching between a native helper and a Node command can therefore invalidate a real same-project build unnecessarily.

**Recommended repair and regressions:** Normalize the project and package roots to consistent physical identities before deciding which source roots already cover a package. Preserve stable logical file names and existing link restrictions. Test source hash and receipt freshness equivalence, not only package-export validation, across short/expanded roots and an actual external-package control.

**Limits and controls:** This uses a real 8.3 alias available in this Windows TEMP environment. The files and packages are simulated. It is distinct from C07’s now-passing local-package location check.


<a id="d06"></a>

## D06 — P2: The native Unity build inventory omits hidden player files and undercounts size

**Locations:** [assets/unity-project-template/tools/unity/build-unity.ps1:55](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/unity/build-unity.ps1:55>); [assets/unity-project-template/tools/studio/evidence.mjs:104](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/evidence.mjs:104>).

**Reproduction and observed result:** Use a copied simulated Editor that produces a normal valid-shaped player plus a hidden 2 MiB HiddenData.bin companion. Run the actual native build wrapper with a 1 MiB approved budget. The wrapper exits successfully, registers a passed build and lists only Game.exe and UnityPlayer.dll. Performance validation then passes because it totals that incomplete list. Packaging later rejects the candidate’s real directory. Removing the hidden file makes the ordinary packaging control succeed.

**Impact:** Get-ChildItem lacks -Force when collecting output files. The C03 byte-budget repair measures the provided list accurately, but the native producer can omit real payload files. This also turns a successful build into a later packaging failure instead of identifying the inventory problem at collection/registration.

**Recommended repair and regressions:** Collect all regular player files, including hidden files and hidden directories, while retaining link/nonregular guards. Validate a complete canonical candidate inventory before certifying the build or using it for size checks. Add hidden file, hidden subdirectory and ordinary companion-file controls.

**Limits and controls:** The existing package comparison blocks shipment of this incomplete inventory. This round demonstrates a passed build/size check and later workflow failure, not a new complete shipment-readiness bypass. No real game was built.


<a id="d07"></a>

## D07 — P2: Unity writer-lock recovery cannot distinguish a reused PID after restart

**Locations:** [assets/unity-project-template/tools/studio/studio.mjs:180](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/studio.mjs:180>).

**Reproduction and observed result:** Create a simulated stale write lease dated 2000 with the PID of the current probe process. Read the actual process creation time from Windows: it was created in 2026, so it cannot be the original recorded owner. Approved recover-write-lock still refuses with “Writer PID is still alive.” Replacing the fixture lease with a nonexistent PID makes the normal dead-owner control recover successfully.

**Impact:** After a crash or restart, Windows can reuse a dead writer’s PID for another process. The recovery code treats any live process with that number as the original owner and can leave a project blocked until the unrelated process exits or someone manually inspects/removes the lease. Unreal already has a creation-time check; Unity does not use an equivalent check.

**Recommended repair and regressions:** Compare the actual process creation time with the lease’s recorded acquisition time using a bounded Windows inspection. Fail conservatively when ownership is unknown, preserve a recovery backup, and never terminate an unrelated process. Add live original-owner, dead PID, recycled PID and inspection-failure cases.

**Limits and controls:** The test simulates the stale record and verifies the real current process birth time; it does not claim to have forced Windows to recycle a PID. No process was stopped and no real project lock was changed.


<a id="d08"></a>

## D08 — P2: The standalone Unreal Node collector rejects a valid shortened output path

**Locations:** [assets/unreal-project-template/tools/unreal/player-inventory.mjs:53](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/player-inventory.mjs:53>).

**Reproduction and observed result:** Prepare a verified disposable directory delivery and independent installation. Ask the standalone Node collector to save a new report under the ordinary short Windows TEMP path. It exits 1 with “Use a fresh output in an existing physical report directory.” Supply the expanded spelling of the same existing parent directory and it exits 0.

**Impact:** The output preflight compares realpath(parent) directly with path.resolve(parent). Those differ for valid 8.3 aliases even when there is no linked ancestor and the directory is the same. The supported portable collector therefore rejects valid Windows output locations based on spelling.

**Recommended repair and regressions:** Compare equivalent physical identities while separately rejecting actual linked report directories and existing outputs. Do not weaken the fresh-file or ancestor-link protections. Add short/expanded path equivalence, a real junction rejection and ordinary output controls.

**Limits and controls:** No file is written on the rejected attempt. This affects the Node collector’s --out path; the probe does not claim the native PowerShell collector rejects the same alias.


<a id="d09"></a>

## D09 — P3: The installed Unity session hook still trusts malformed, oversized saved labels

**Locations:** [assets/unity-project-template/.codex/hooks/session-notes.mjs:15](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/.codex/hooks/session-notes.mjs:15>); [assets/unity-project-template/.codex/hooks/session-notes.mjs:27](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/.codex/hooks/session-notes.mjs:27>); [assets/unity-project-template/.codex/hooks/session-notes.mjs:39](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/.codex/hooks/session-notes.mjs:39>).

**Reproduction and observed result:** Put an object in the disposable state’s stage field and a 12,000-character milestone. Run the actual installed session-notes hook. SessionStart emits a 12,240-character context containing “Stage: [object Object]”. PreCompact writes a 12,238-character note containing the same invalid state summary.

**Impact:** The B23 bounded/validated summary repair applies to the repository/plugin hook, while the installed project hook uses a different implementation. It checks only JSON parsing, echoes unbounded labels and does not mark the summary unverified. A malformed saved state can therefore produce misleading or oversized startup/handoff context.

**Recommended repair and regressions:** Apply the same lightweight contract, label sanitization/bounds and unverified/recovery wording to the installed hook. Check the state file’s bounded regular-file contract before loading it. Cover both SessionStart and PreCompact as well as the plugin hook; preserve normal handoff content within an explicit limit.

**Limits and controls:** A host may truncate hook additional context, but that does not validate the state or bound the note the hook writes. This is a robustness/context issue, not a claim of automatic code execution or real game-state certification.


<a id="d10"></a>

## D10 — P3: Unreal standalone report outputs allow NTFS alternate data streams

**Locations:** [assets/unreal-project-template/tools/unreal/player-inventory.mjs:53](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/player-inventory.mjs:53>); [assets/unreal-project-template/tools/unreal/player-inventory.ps1:70](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/player-inventory.ps1:70>).

**Reproduction and observed result:** Use valid delivery/installation inputs and a fully expanded physical report parent. Give Node --out inventory.txt:node-review, where inventory.txt already exists. It exits 0 and writes JSON into the hidden named stream. Run the standalone PowerShell script under PowerShell 7 with inventory.txt:ps7-review: it also succeeds. The base file’s bytes remain unchanged. Built-in Windows PowerShell 5.1 rejects this path as unsupported, providing a runtime-specific negative control.

**Impact:** The helpers promise a fresh inventory output, but a second colon after the drive creates an alternate stream attached to an existing file instead of a normal report file. The Unity C14 path repair does not cover these standalone Unreal absolute-output paths, and PowerShell runtime differences conceal the gap.

**Recommended repair and regressions:** Reject alternate-stream syntax and invalid/control characters in the path portion after a legitimate Windows drive/UNC prefix before any write. Keep CreateNew/wx and physical-directory protections. Exercise Node, PowerShell 7 and built-in Windows PowerShell with normal fresh-file and existing-output controls.

**Limits and controls:** The output path is supplied by the caller; this is not an automatic arbitrary-path write or a readiness bypass. The demonstrated effect is unexpected stream creation in disposable files. No real user file was modified.


<a id="d11"></a>

## D11 — P3: Inherited Unreal CLI command names produce a non-JSON error response

**Locations:** [assets/unreal-project-template/tools/unreal/studio.mjs:26](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio.mjs:26>); [assets/unreal-project-template/tools/unreal/studio.mjs:70](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio.mjs:70>).

**Reproduction and observed result:** Run the real Unreal CLI with toString --project pointing to a valid disposable project. The inherited Object.prototype name passes the command membership test. No command branch returns a value. The entry point first prints undefined, then prints an error JSON object after dereferencing result.ok. The exit code is 1, and the combined output is not valid JSON.

**Impact:** A malformed command follows the wrong path and breaks the CLI’s structured error contract. Programs that parse one JSON response cannot read the error. This remains a narrow input-handling issue; it does not approve a milestone or write project state.

**Recommended repair and regressions:** Use own-property membership for command tables, validate dispatch completeness and emit exactly one structured error response. Cover toString, constructor, __proto__, an ordinary unknown command and normal help/status commands.

**Limits and controls:** The command fails rather than silently succeeding. This finding is specifically the malformed response and inherited dispatch lookup, not an authorization or code-execution claim.

## Coverage of this round

| Area | Reviewed and checked | Result / practical limit |
| --- | --- | --- |
| Release metadata, complete inventories and installation | Plugin version, both installers, source/destination separation, conflict/backups, metadata preflight and complete file lists; template/session suite rerun. | No additional installer defect confirmed. Existing incomplete-bundle and destination guards stay green. |
| Project selection and path identities | Engine boundaries, nested paths, normal/8.3/physical paths and standalone report parents. | D01, D05 and D08. Existing Unity location/linked-descriptor checks still pass. |
| State/history and recovery | Exact serialized-size limits, revisions, immutable receipts, retirement and actual process ownership. | D02 and D07. The C01 size-boundary regressions pass. Recovery does not add archival or repair arbitrary legacy journal corruption. |
| Tasks, observations and defects | Plan/source/candidate binding, task semantics/inputs, original fixtures, failed-attempt links, rechecks and later evidence consumption. | D03. Existing task-completion and bug-definition cases remain green. |
| Native Unity operations | Preparation/build/test flow, process handling, writer borrowing, companion collection, report/recipe matching and NUnit validation. | D06. Real Editor compilation/execution was not performed. |
| Unreal managed operations and inputs | Native command construction, target/runtime receipts, no-op compile provenance, Automation results, effective plugins and admitted engine/SDK/external inputs. | Existing tests pass; actual UBT/UAT/Editor/plugin behavior remains a real-project rehearsal item. |
| Release lifecycle and authorization | All milestones through shipment, publication/customer path, complete, reopen and mutations invalidating approval. | D04. The earlier completed-plan update guard still passes. |
| Signing and exact payloads | Approved copy/policy, preserved PE image, publisher proof, post-verification payload stability, selected launcher and derivative binding. | Existing signing and C09/C10 cases pass. Simulated signatures establish code-path behavior, not real certificate trust. |
| Delivery and installation | ZIP/directory contents, candidate provenance, separate installed roots and standalone collectors on supported Windows runtimes. | D08 and D10. Normal archive/installation guards still pass. |
| Performance, hardware and rights | Candidate byte accounting, measured-value checks, selected hardware/languages, source coverage, ownership groups, credits and known issues. | D06 affects the native inventory consumed by size checks. No new rights/human-truth claim is made. |
| Hooks and CLI contracts | Plugin and installed project hooks, summaries, persisted handoffs, options and structured error output. | D09 and D11. The repaired plugin hook remains covered separately. |
| Documentation, skills and portability | Skill/role parsing, source-relative imports, internal links, version consistency, guidance/CLI examples and limited secret-pattern scan. | Static checks pass. External release/version/compatibility recommendations were not re-researched in this local code review. |

Several findings extend an earlier repair into another entry point or a later phase. D01/D09 concern separate native/installed paths; D03 concerns consumption after task completion; D04 concerns invalidating operations beyond updatePlan; D05 concerns source coverage beyond package-export comparison; D06 concerns the inventory producer feeding the size repair; D10 concerns Unreal standalone outputs beyond Unity project-relative paths. They are not counted as failures of the earlier passing regressions.

## Verification and retained evidence

| Existing suite | Passed |
| --- | ---: |
| Unity | 173 |
| Template / installer / session | 35 |
| Unreal project facts | 12 |
| Unreal workflow | 78 |
| Total | **298** |

The final complete run used Node **v24.22.2** and PowerShell **7.6.5**, with zero failures, skips or cancellations. Unity cases were assigned exactly once to three disjoint exact-name partitions; the other three suites ran in full. All **159** captured non-Markdown implementation/configuration/test files stayed unchanged during the run.

All **11/11** counterexamples also reproduced in one combined final run through the normal Windows PATH, using Node **v24.22.2** and PowerShell **7.6.9**, with zero failed, skipped or cancelled probes. The standalone-output probe additionally exercises built-in Windows PowerShell 5.1. All focused probes assert the demonstrated **undesired behavior**. A passing counterexample is not a passing correctness regression or proof of a shipped game. The next repair should turn these into permanent tests asserting rejection, freshness or the intended successful control.

Static checks pass for **45 JavaScript modules, 23 PowerShell scripts, 29 JSON/assembly definitions, 43 TOML files, 13 YAML files and 13 skills**, including the 41 engine role definitions. All **134** relative JavaScript imports and the current documentation links resolve. The complete 0.24.1 template/skill inventory matches. The limited secret-pattern scan found no matches; it is not an exhaustive security/privacy audit.

Local ignored evidence is under `.cache/review-round4-2026-11-03/`: `findings.json`, the two probe harnesses and their logs/results, `test-summary.json`, four complete-suite logs, `normal-runtime-summary.json`, `normal-runtime-regressions.log`, `static-review.json`, `powershell-parse.json`, `start-hashes.json` and `final-integrity.json`. Partial battery-interrupted logs are under `interrupted-by-battery/`. Exploratory failed hypotheses/controls were kept separately and are not represented as confirmed findings or final passing probe results.

Every project, engine tool, player image, observation, approval and signature used by the probes is explicitly simulated in an isolated OS temporary directory. The Node/PowerShell/filesystem behaviors themselves were exercised on Windows. Cleanup checks constrain deletion to each test’s generated temporary roots. No real user project or process was changed.

## Recommended next repair batch

1. Close the wrong-project write and bind recovery freshness to a genuinely new observation/run.
2. Recheck task-input stamps at milestone consumption and apply a complete-release policy to every invalidating operation.
3. Normalize physical path identity consistently, collect the whole native player inventory, and distinguish writer ownership from PID reuse.
4. Bring installed hooks and standalone outputs under the corresponding bounded-summary/path contracts; fix inherited CLI dispatch/error output.
5. Add positive and negative regressions across all affected entry points, then rerun the complete suite. Preserve sealed history and the previous repairs.

## Remaining limits

This round does not establish real Unity/Unreal compilation, cooking, player launch, native plugin compatibility, actual human enjoyment, physical PC/GPU performance, clean-Windows prerequisites, real Authenticode trust, live services or customer store delivery. Those remain explicit real-project rehearsals. A conservative declaration of engine/toolchain inputs is not universal discovery of custom build/cook dependencies. Existing state-size, hashing-cost and channel-adapter limits remain.

The review is broad and evidence-backed, but it cannot guarantee that every possible defect has been found. No speculative concern was promoted merely to increase the count. The findings above remain **unfixed in this review-only round**.
