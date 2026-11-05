> Follow-up: all 23 findings were repaired locally. See [BROAD-FIXES.md](BROAD-FIXES.md) for the changes, compatibility notes and final verification. This document records the earlier review baseline; its line references and unfixed descriptions are historical.

# PikasStudio: second broad review

Review date: 2 November 2026. Local repository: `C:/Users/john doe/Desktop/EX/PikasStudio`.
Baseline: version 0.24.0, commit `1f93be6ffce8f92191f6685da3e6bf6e785386d9`, including the previous local fixes.

## Result

**23 additional distinct findings: 2 P1, 17 P2 and 4 P3.** All are supported by targeted local counterexamples. The final 24-probe run completed with 24 passes and no failures, skips or cancellations. Here a passing probe means it successfully reproduced the undesired behavior; it does not mean the implementation passed a new correctness test.

The clone is still complete: this review found validation, workflow and failure-handling gaps rather than missing tracked template files. The earlier 250 passing regression cases did not cover these counterexamples. Their prior result is not a certification of all behavior.

The most urgent repairs are Unity’s live installation freshness check and its failure tracking before builds/tests. Next address invalid Unreal evidence ingestion, write boundaries, output provenance, declared coverage, and exact task/approval/verification bindings.

**No implementation files were changed during this second review.** The previous fixes were preserved. This report and ignored local probe/audit files were added. Nothing was committed, pushed, published, signed, or installed into a real game.

## Priorities and finding index

P1 means repair before trusting the affected release-readiness path. P2 means a concrete correctness/reliability defect to fix in the next repair batch. P3 means a narrower malformed-input or validation hardening issue. Ordering within a priority reflects suggested repair order, not a claim that every failure has identical impact.

| ID | Priority | Finding | Probe evidence |
| --- | --- | --- | --- |
| B01 | P1 | [Unity accepts changed installed files during fresh delivery validation](#b01) | U01 |
| B02 | P1 | [Unity preparation failure does not invalidate existing readiness](#b02) | U04 |
| B03 | P2 | [Unreal can commit an evidence receipt that its reader rejects](#b03) | R11 |
| B04 | P2 | [Hardlinked writable destinations can modify files outside the project](#b04) | U06, I03 |
| B05 | P2 | [Unreal standalone inspection does not bind its claimed source to the candidate](#b05) | R03 |
| B06 | P2 | [Unreal compile evidence can reuse stale products after a no-output run](#b06) | R01 |
| B07 | P2 | [Unreal feature/content coverage accepts only part of the declared files](#b07) | R02 |
| B08 | P2 | [Unity native batch operations check the writer lease without holding one](#b08) | U04 |
| B09 | P2 | [Both installers discover malformed release metadata after copying files](#b09) | I01 |
| B10 | P2 | [Unity installer reports success for an empty template bundle](#b10) | I02 |
| B11 | P2 | [A Unity scope grant can authorize repeated unrelated scope/budget changes](#b11) | U02 |
| B12 | P2 | [Unity installation inventory lacks required inspection timing](#b12) | U05 |
| B13 | P2 | [Unity accepts zero-valued player performance measurements](#b13) | U03 |
| B14 | P2 | [Unreal task completion accepts runtime evidence from another candidate](#b14) | R04 |
| B15 | P2 | [Unreal finish-task rewrites a completed task record](#b15) | R05 |
| B16 | P2 | [Unreal defect resolution accepts an obsolete verification definition](#b16) | R06 |
| B17 | P2 | [Unreal project-local additional roots are omitted from ownership groups](#b17) | R07 |
| B18 | P2 | [Unreal Windows-only verification accepts contradictory OS descriptions](#b18) | R09, R10 |
| B19 | P2 | [Unity integration discovery still miscompares shortened Windows paths](#b19) | U07 |
| B20 | P3 | [Shared project discovery skips a linked descriptor marker and falls back to an ancestor](#b20) | U08 |
| B21 | P3 | [Unreal x64 image screening accepts a truncated non-executable PE header](#b21) | R08 |
| B22 | P3 | [Unity schema validation treats inherited property names as declared fields](#b22) | U09 |
| B23 | P3 | [Unity session summaries emit invalid multiline and very long labels](#b23) | U10 |

## Detailed findings

<a id="b01"></a>
### B01 — P1: Unity accepts changed installed files during fresh delivery validation

**Location:** [assets/unity-project-template/tools/studio/delivery.mjs:53](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/delivery.mjs:53>).

**Reproduction and result:** Create a valid candidate, copy it to a separate real installation directory, collect its inventory, and record a valid package-verification receipt. Replace the installed Game.exe with different bytes. Calling validateReceipt with fresh:true still returns no errors. The validator compares the retained inventory with the candidate and rechecks directory identity, but does not inventory the live installed files again.

**Impact:** A current package/delivery check can remain passed after the installed player changes. This weakens the meaning of current installation freshness, especially when later work relies on an existing receipt.

**Recommended repair and regression:** When the installation is locally available, re-inventory and compare its complete path/hash set with the selected candidate. Add changed-file, added-file and removed-file regressions. Keep unavailable remote installations explicitly historical/portable rather than silently treating them as a live inspection.

**Limits:** The retained snapshot itself is hash protected. The defect is the missing comparison with currently available installed bytes; this probe does not establish actual player behavior.

<a id="b02"></a>
### B02 — P1: Unity preparation failure does not invalidate existing readiness

**Location:** [assets/unity-project-template/tools/unity/prepare-unity.ps1:9](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/unity/prepare-unity.ps1:9>); [assets/unity-project-template/tools/unity/build-unity.ps1:16](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/unity/build-unity.ps1:16>); [assets/unity-project-template/tools/unity/run-unity-tests.ps1:18](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/unity/run-unity-tests.ps1:18>).

**Reproduction and result:** Start with a fully simulated shipment-ready fixture whose ready-check passes. Run preparation with a mock Editor that exits unsuccessfully before changing source. The command fails, but no failed receipt is registered, the evidence count is unchanged, and ready-check still passes. Build and test wrappers invoke preparation before creating their own execution receipt.

**Impact:** The governing state can report readiness after the latest managed preparation attempt failed. A user resuming from status/next may not be led back to that failed operation.

**Recommended repair and regression:** Register a managed preparation attempt before launching the Editor, retain its failure/interruption, and block the affected workflow until a matching successful retry. Exercise nonzero exit, timeout, missing/malformed preparation report and package-export import failure.

**Limits:** The process error and run files are visible; the failure is not completely lost. The gap is that the readiness/failure system does not govern it. All preparation here was simulated.

<a id="b03"></a>
### B03 — P2: Unreal can commit an evidence receipt that its reader rejects

**Location:** [assets/unreal-project-template/tools/unreal/studio-core.mjs:123](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:123>); [assets/unreal-project-template/tools/unreal/studio-core.mjs:143](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:143>); [assets/unreal-project-template/tools/unreal/studio-core.mjs:153](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:153>).

**Reproduction and result:** Plan a vision observation with the normal player check. Submit a structurally valid report containing that check plus candidate-stability. recordObservation reports success and commits the receipt, then the recorder appends another candidate-stability check. Reading the registered receipt immediately throws “Check IDs contains duplicates.” The plan builder reserves system IDs, but the incoming report can contain extra IDs not present in its plan.

**Impact:** Ordinary report ingestion can create internally invalid registered evidence. Later evidence scans and next-action selection encounter damaged evidence and require recovery/retirement rather than continuing normal work.

**Recommended repair and regression:** Reject every reserved system ID in incoming reports before writes, including hardware-identity, verification-input-stability and candidate-stability. Validate the final assembled report before retaining/indexing it. Test that rejection leaves state/history unchanged.

**Limits:** This does not forge a successful release; it corrupts the workflow’s own accepted receipt contract. The original report need not contain duplicate IDs.

<a id="b04"></a>
### B04 — P2: Hardlinked writable destinations can modify files outside the project

**Location:** [assets/unity-project-template/tools/studio/paths.mjs:14](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/paths.mjs:14>); [assets/unity-project-template/.codex/hooks/lifecycle-audit.mjs:26](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/.codex/hooks/lifecycle-audit.mjs:26>); [scripts/install-unity-project.ps1:123](<C:/Users/john doe/Desktop/EX/PikasStudio/scripts/install-unity-project.ps1:123>); [scripts/install-unreal-project.ps1:116](<C:/Users/john doe/Desktop/EX/PikasStudio/scripts/install-unreal-project.ps1:116>).

**Reproduction and result:** Two independent sinks were reproduced. First, hardlink the audit output to a disposable file outside the project and run the lifecycle hook: the outside alias gains the appended event. Second, install either starter, replace the installed AGENTS.md with a hardlink to an outside copy with the same expected old bytes, change the incoming template, and update: both installers overwrite the outside alias. Symbolic-link/reparse-point checks do not detect hardlinks.

**Impact:** The path guards do not guarantee that an in-place append/overwrite affects only a project-owned file. This matters for user-managed linked files and any workflow that relies on those guards as its write boundary.

**Recommended repair and regression:** For mutable existing files, reject multiple hardlinks or use safe replacement semantics that break the link instead of changing the shared file object. Cover installer updates/backups/conflict sinks and hook append outputs. Preserve external aliases in regression tests.

**Limits:** This requires a pre-existing same-volume hardlink writable by the current user. It is not a demonstrated remote attack. Every outside file used here was an isolated disposable test file.

<a id="b05"></a>
### B05 — P2: Unreal standalone inspection does not bind its claimed source to the candidate

**Location:** [assets/unreal-project-template/tools/unreal/player-inventory.mjs:27](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/player-inventory.mjs:27>); [assets/unreal-project-template/tools/unreal/player-inventory.ps1:51](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/player-inventory.ps1:51>); [assets/unreal-project-template/tools/unreal/delivery.mjs:57](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/delivery.mjs:57>).

**Reproduction and result:** Prepare a valid directory delivery. Pass the actual candidate output as install, but an unrelated empty directory as source to inspectLocal. The collector accepts it as a separate installation because only the caller-selected roots are compared. Then legitimately move the whole project: the retained old installation path becomes unavailable, and validateInstallation accepts the report against the moved project. The captured source identity was never the candidate source.

**Impact:** Portable evidence can claim independent installation even though the inspected payload was the candidate output itself. Relocation/unavailable-path behavior prevents the later live separation check from correcting the bad provenance.

**Recommended repair and regression:** Bind the collector’s source to a manifest/candidate identity, inspect the claimed source payload, and retain enough provenance to validate separation after project relocation. Test unrelated/empty sources, candidate-as-install, aliases and moved projects.

**Limits:** The complete sequence was reproduced with the JavaScript collector. The PowerShell collector has the analogous caller-controlled Source comparison by inspection. Existing live checks correctly reject candidate overlap while the original path is still present.

<a id="b06"></a>
### B06 — P2: Unreal compile evidence can reuse stale products after a no-output run

**Location:** [assets/unreal-project-template/tools/unreal/run.mjs:79](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/run.mjs:79>); [assets/unreal-project-template/tools/unreal/run.mjs:87](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/run.mjs:87>).

**Reproduction and result:** Run a managed mock compile that creates a target receipt and executable. Change Source/Loop.cpp. Run the configured tool again with zero exit but no outputs. The second managed compile passes, retains the old target receipt/products, and records a new source hash; the target receipt modification time is unchanged.

**Impact:** A successful exit plus pre-existing outputs can be presented as compile evidence for changed source without a demonstrated binding between that source and those products.

**Recommended repair and regression:** Define and verify output reuse provenance: a genuine no-op build must establish why existing products are current for the source/tool/target configuration. Capture pre-run product identities and require trustworthy build-result evidence rather than treating presence after execution as sufficient. Add both a stale-output negative case and a legitimate incremental/no-op positive case.

**Limits:** This is an adapter-contract counterexample using a configured mock, not a demonstrated bug in real UnrealBuildTool. Unchanged timestamps alone are not a valid reason to reject a legitimate incremental build.

<a id="b07"></a>
### B07 — P2: Unreal feature/content coverage accepts only part of the declared files

**Location:** [assets/unreal-project-template/tools/unreal/release-checks.mjs:35](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/release-checks.mjs:35>).

**Reproduction and result:** Declare a content item requiring both Main.umap and Required.uasset. Submit a passed content observation whose coverage lists only Main.umap. The observation passes. The validator verifies every provided file belongs to the expected set, but never requires every expected file to be provided.

**Impact:** A content/feature completion check may omit required input files while claiming coverage of the entire declared item.

**Recommended repair and regression:** Compare the complete expected and provided path/hash sets in both directions, or require explicitly reviewed exclusions. Test a missing file, extra file, duplicate file and changed hash for both feature and content observations.

**Limits:** The general source snapshot still includes the omitted file, so later source changes can invalidate evidence. This finding concerns completeness of the observation’s declared coverage at the time it passes.

<a id="b08"></a>
### B08 — P2: Unity native batch operations check the writer lease without holding one

**Location:** [assets/unity-project-template/tools/unity/common.ps1:36](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/unity/common.ps1:36>); [assets/unity-project-template/tools/unity/prepare-unity.ps1:5](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/unity/prepare-unity.ps1:5>); [assets/unity-project-template/tools/unity/build-unity.ps1:15](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/unity/build-unity.ps1:15>); [assets/unity-project-template/tools/unity/run-unity-tests.ps1:17](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/unity/run-unity-tests.ps1:17>).

**Reproduction and result:** Inside the running mock preparation process, inspect production/.editor-writer.lock: it does not exist. The batch wrappers reject an existing lease at startup, but never acquire an operation-owned lease for their own lifetime.

**Impact:** A cooperative CLI/MCP writer can acquire the studio lease after the startup check while native batch work is running. The documented one-writer convention is therefore not coordinated across these paths.

**Recommended repair and regression:** Acquire an owned lease atomically before preparation and hold it through the complete build/test sequence. Release only the matching owner/token in finally. Support nested preparation under that same operation rather than rejecting its own lease. Test overlapping cooperative writers and all failure exits.

**Limits:** Unity’s own project lock and post-run source checks offer separate protection/detection. The probe establishes a missing studio lease; it does not demonstrate actual scene corruption in a real Editor.

<a id="b09"></a>
### B09 — P2: Both installers discover malformed release metadata after copying files

**Location:** [scripts/install-unity-project.ps1:127](<C:/Users/john doe/Desktop/EX/PikasStudio/scripts/install-unity-project.ps1:127>); [scripts/install-unreal-project.ps1:120](<C:/Users/john doe/Desktop/EX/PikasStudio/scripts/install-unreal-project.ps1:120>).

**Reproduction and result:** Use a complete copied bundle with malformed .codex-plugin/plugin.json, then install into an otherwise valid disposable project. Both installers fail only after copying template files. The tested Unity project gains 154 entries and the Unreal project 90 before the metadata error.

**Impact:** Installation failure leaves a partial installation without a normal completed installation record, making retry and diagnosis harder. The existing path-conflict preflight does not cover this metadata failure.

**Recommended repair and regression:** Parse and validate all bundle metadata, required versions and manifest inputs before any project mutation. Consider staging/rollback for failures that remain possible during copying. Add an unchanged-destination assertion for malformed, missing and invalid-version metadata.

**Limits:** The counts describe these specific fixtures, not every installation. Existing user files were not intentionally erased by this probe.

<a id="b10"></a>
### B10 — P2: Unity installer reports success for an empty template bundle

**Location:** [scripts/install-unity-project.ps1:80](<C:/Users/john doe/Desktop/EX/PikasStudio/scripts/install-unity-project.ps1:80>); [scripts/install-unity-project.ps1:127](<C:/Users/john doe/Desktop/EX/PikasStudio/scripts/install-unity-project.ps1:127>).

**Reproduction and result:** Create a bundle with the installer, valid plugin metadata, and existing but empty Unity-template and skills directories. Installation reports success and writes its receipt even though the installed project has no AGENTS.md or studio tools.

**Impact:** A truncated or incorrectly packaged release can produce a reassuring successful installation with the functional starter missing.

**Recommended repair and regression:** Preflight an explicit required-file inventory for the bundle/version before writes. Reject empty/incomplete template trees, and verify the installed mandatory files before reporting success. Include a negative packaging test.

**Limits:** The actual cloned repository is complete. This is missing installer validation for damaged/distributed bundles. Unreal did not report success for the empty-bundle variant; it failed later, so this success finding is Unity-only.

<a id="b11"></a>
### B11 — P2: A Unity scope grant can authorize repeated unrelated scope/budget changes

**Location:** [assets/unity-project-template/tools/studio/studio.mjs:262](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/studio.mjs:262>); [assets/unity-project-template/tools/studio/studio.mjs:301](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/studio.mjs:301>).

**Reproduction and result:** Record one scope decision describing approval of an optional feature. Use its ID for a scope update, then reuse the same ID for a different feature and a memory budget of 999999. Both updates pass within the one-hour window. Validation checks decision ID/kind/age but does not bind the grant to the proposed change or consume it.

**Impact:** An earlier approval can be accidentally reused for product/budget changes the user did not approve, despite revision-safe state writes.

**Recommended repair and regression:** Bind approval to an exact normalized before/after change or reviewed proposal hash and expected revision. Consume it once for that change; make harmless retry behavior explicit. Test a second unrelated update and altered proposal.

**Limits:** Consent flags and names are records of authorization, not authentication. This finding concerns stale/overbroad reuse within the intended workflow, not a claim of independent access control.

<a id="b12"></a>
### B12 — P2: Unity installation inventory lacks required inspection timing

**Location:** [assets/unity-project-template/tools/studio/delivery.mjs:53](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/delivery.mjs:53>); [assets/unity-project-template/tools/studio/delivery-tools.mjs:49](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/delivery-tools.mjs:49>).

**Reproduction and result:** Record a package-verification receipt with a structurally valid installed inventory containing no recorded_at field. Fresh receipt validation passes. The normal collector emits an inspection timestamp, but the validator does not require or relate it to the player observation.

**Impact:** Portable installation evidence cannot establish that the inventory inspection covered the player observation, even when all retained file hashes are intact.

**Recommended repair and regression:** Require a valid inspection timestamp, bind it to the specific candidate/delivery, and enforce the documented inspection-to-player chronology. Add absent, invalid, future and out-of-window cases.

**Limits:** This is separate from B01: chronology remains relevant when the original installation is on another PC or no longer available. A timestamp alone still does not prove a game was launched.

<a id="b13"></a>
### B13 — P2: Unity accepts zero-valued player performance measurements

**Location:** [assets/unity-project-template/tools/studio/evidence.mjs:98](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/evidence.mjs:98>).

**Reproduction and result:** Create a player performance receipt with frame_time_p95_ms, memory_peak_mb, build_size_mb and startup_seconds all equal to zero. Supply the otherwise required report/artifacts and budgets. Fresh validation passes because the numeric guard rejects negative values but permits zero.

**Impact:** Default/uninitialized measurements can satisfy all performance budgets, including impossible zero player memory and build size.

**Recommended repair and regression:** Require positive values for memory, build size and frame time. Define any legitimate zero timing semantics explicitly rather than permitting all zeros. Test default-zero and partial/missing measurement output.

**Limits:** The probe checks report semantics; arbitrary fabricated measurement artifacts remain outside what a schema alone can authenticate.

<a id="b14"></a>
### B14 — P2: Unreal task completion accepts runtime evidence from another candidate

**Location:** [assets/unreal-project-template/tools/unreal/studio-core.mjs:316](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:316>).

**Reproduction and result:** Select a Development package, record the task’s own passed feature observation, then select a different Shipping package from the same source. finishTask accepts the old feature observation and marks the task done. It checks source, kind, task context and definition, but not the selected build ID for runtime evidence.

**Impact:** Task completion can imply verification of the selected candidate while its attached runtime proof belongs to a different build/configuration.

**Recommended repair and regression:** For runtime verification kinds, require the current selected candidate and applicable environment/recipe compatibility when completing the task. Keep planning-only evidence independent of a build. Test candidate/configuration changes without source changes.

**Limits:** Separate release gates still validate current-candidate evidence. This probe demonstrates incorrect task completion, not an end-to-end release bypass.

<a id="b15"></a>
### B15 — P2: Unreal finish-task rewrites a completed task record

**Location:** [assets/unreal-project-template/tools/unreal/studio-core.mjs:316](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:316>); [assets/unreal-project-template/tools/unreal/studio-core.mjs:323](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:323>).

**Reproduction and result:** Complete a vision task with valid evidence A. Record new valid evidence B for the same task. Call finishTask again: it replaces the completed task’s evidence list with B. setTasks explicitly preserves completed task records, but finishTask has no equivalent status guard.

**Impact:** The current completed-work record can change despite the documented contract that completed records stay unchanged and new work uses a follow-up task.

**Recommended repair and regression:** Reject mutation of a done task, or allow only an exact idempotent retry of the same completion. Create a separate explicit follow-up/revalidation record for new evidence. Test that prior completed records remain byte-for-byte stable.

**Limits:** The append-only journal retains the earlier state. This is a mutable current completion record, not deletion of the historical journal.

<a id="b16"></a>
### B16 — P2: Unreal defect resolution accepts an obsolete verification definition

**Location:** [assets/unreal-project-template/tools/unreal/studio-core.mjs:356](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:356>); [assets/unreal-project-template/tools/unreal/studio-core.mjs:362](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:362>).

**Reproduction and result:** Create a bug verified by Automation, then run passing Automation. Add a required test fixture under production and update the plan’s test inputs. The current Automation definition hash now differs from the old receipt, while the source snapshot remains unchanged. resolveDefect still marks the bug resolved using that old receipt.

**Impact:** A bug can be closed without executing the changed verification definition or newly required fixture. Checking only the old retained inputs does not prove the new required inputs were exercised.

**Recommended repair and regression:** Require the receipt’s current definition hash and complete current verification-input set, alongside the existing defect/source/candidate binding. Test added and removed fixtures and changed test definitions.

**Limits:** The final Automation gate separately requires current verification. This finding is an incorrect defect-resolution state, not proof that every release gate accepts the obsolete check.

<a id="b17"></a>
### B17 — P2: Unreal project-local additional roots are omitted from ownership groups

**Location:** [assets/unreal-project-template/tools/unreal/release-checks.mjs:7](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/release-checks.mjs:7>); [assets/unreal-project-template/tools/unreal/project-facts.mjs:77](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/project-facts.mjs:77>); [assets/unreal-project-template/tools/unreal/full-inputs.mjs:78](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/full-inputs.mjs:78>).

**Reproduction and result:** Declare AdditionalRootDirectories:["ThirdParty"] and place a library source file under ThirdParty/Library. Enable full-input capture. The file is included in the full source snapshot, but none of ownershipRequirements’ project/content/engine/plugin groups covers it. Local additional roots do not receive the explicit external-root ownership group.

**Impact:** An admitted build input can fall outside all required ownership/provenance checks even though its bytes are tracked for freshness.

**Recommended repair and regression:** Derive ownership coverage from every admitted source root and verify that every relevant input belongs to a reviewed group. Add local AdditionalRootDirectories and AdditionalPluginDirectories cases without double-counting normal plugin groups.

**Limits:** This is an automated coverage omission. File presence or a group label cannot determine actual license rights; a real provenance review remains necessary.

<a id="b18"></a>
### B18 — P2: Unreal Windows-only verification accepts contradictory OS descriptions

**Location:** [assets/unreal-project-template/tools/unreal/contract.mjs:80](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/contract.mjs:80>); [assets/unreal-project-template/tools/unreal/studio-core.mjs:104](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:104>); [assets/unreal-project-template/tools/unreal/release-checks.mjs:66](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/release-checks.mjs:66>).

**Reproduction and result:** Two paths pass contradictory platform facts. A hardware profile whose os is “SIMULATED Ubuntu Linux” is accepted, and a matching ActualHardware observation passes. Separately, a CleanWindows prerequisite observation with baseline.os set to that Linux string passes when the other baseline flags are valid.

**Impact:** Labels such as ActualHardware and CleanWindows can override explicit contradictory OS data in a Windows-only workflow. A mistaken profile/baseline can be treated as satisfying the selected target-PC requirement.

**Recommended repair and regression:** Represent the observed OS family/architecture in validated fields, require Windows/x64 where applicable, and reject contradictions across plan, observed hardware and prerequisite baseline. Retain descriptive version text separately. Test both ingress paths.

**Limits:** This detects internally contradictory reports; it cannot authenticate an honest human’s physical PC by string validation alone. Both reproductions use conspicuously labelled simulation data.

<a id="b19"></a>
### B19 — P2: Unity integration discovery still miscompares shortened Windows paths

**Location:** [assets/unity-project-template/tools/unity/check-integrations.ps1:5](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/unity/check-integrations.ps1:5>); [assets/unity-project-template/tools/unity/check-integrations.ps1:23](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/unity/check-integrations.ps1:23>).

**Reproduction and result:** Create a valid project-local MCP dependency using file:../ThirdParty/MCP and package metadata version 9.9.9. Run check-integrations with the project’s shortened Windows root: package_version is null. Repeat with the physical expanded root: it is 9.9.9. Resolve-Path retains a short root while GetFullPath expands the local reference, so the textual containment comparison fails.

**Impact:** The helper can misreport an installed local integration as unknown/missing on this Windows account’s actual short TEMP paths, despite the earlier normalization fixes in other helpers.

**Recommended repair and regression:** Normalize both root and local package paths consistently before containment checks, using the same physical/path policy as the other project helpers. Keep an explicit shortened-root regression with an existing local package.

**Limits:** The probe used SkipOnline and a fake missing CLI; no latest-version lookup or external service influenced the result.

<a id="b20"></a>
### B20 — P3: Shared project discovery skips a linked descriptor marker and falls back to an ancestor

**Location:** [assets/unity-project-template/tools/studio/project-root.mjs:11](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/project-root.mjs:11>).

**Reproduction and result:** Inside a Unity project, create a nested directory containing Nested.uproject as a junction to another disposable directory. Invoke a Unity snapshot with that nested directory as the project argument. findProject ignores the linked descriptor because entry.isFile() is false, finds the ancestor Unity project, and writes the snapshot there.

**Impact:** Malformed/unsupported linked engine markers can silently select an ancestor project instead of stopping at the requested project boundary.

**Recommended repair and regression:** Recognize descriptor-looking names as boundaries before following or rejecting their file type. Reject linked/nonregular descriptors explicitly and require an intentional root selection when the supplied directory is invalid. Test that no ancestor write occurs.

**Limits:** This is a hardening case involving a malformed directory-junction descriptor. A true file-symlink reproduction could not be run because this account lacks file-symlink permission. The static isFile condition also skips file symlinks, but that separate variant is not claimed as dynamically tested.

<a id="b21"></a>
### B21 — P3: Unreal x64 image screening accepts a truncated non-executable PE header

**Location:** [assets/unreal-project-template/tools/unreal/pe-payload.mjs:3](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/pe-payload.mjs:3>).

**Reproduction and result:** Create a 70-byte file with MZ, an e_lfanew offset of 64, PE signature and x64 machine value. It has no complete COFF header, optional header or sections. assertWin64 returns true.

**Impact:** The helper establishes a few magic bytes, not a structurally valid Windows x64 executable. Corrupt products can get past this early architecture check.

**Recommended repair and regression:** Validate the complete bounded PE/COFF/optional-header/section layout, executable characteristics and supported x64 optional-header type. Reuse suitable existing parsing logic where possible. Test truncation, inconsistent lengths and wrong architecture.

**Limits:** Real player/human checks remain required. Passing this parser alone is not a demonstrated playable-build or release-gate bypass. Keep the expected contract explicit if the helper is intentionally only a shallow screen.

<a id="b22"></a>
### B22 — P3: Unity schema validation treats inherited property names as declared fields

**Location:** [assets/unity-project-template/tools/studio/lib.mjs:53](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/lib.mjs:53>).

**Reproduction and result:** Add an ordinary unknown top-level state field: schemaErrors rejects it. Add an own constructor, toString or __proto__ field through JSON parsing: schemaErrors and validateState accept it despite additionalProperties:false. The lookup schema.properties?.[key] reads inherited Object.prototype members as though they were declared property schemas.

**Impact:** The custom schema evaluator does not enforce its stated strict field contract for those names, allowing malformed records to pass validation.

**Recommended repair and regression:** Use own-property checks for schema property lookup and required-field presence, or null-prototype dictionaries. Add inherited-name tests at state/receipt and nested object levels.

**Limits:** No global prototype pollution, code execution or authentication bypass was demonstrated. The confirmed issue is strict schema enforcement.

<a id="b23"></a>
### B23 — P3: Unity session summaries emit invalid multiline and very long labels

**Location:** [scripts/session-context.mjs:63](<C:/Users/john doe/Desktop/EX/PikasStudio/scripts/session-context.mjs:63>).

**Reproduction and result:** Change Unity state.stage to an invalid multiline string and milestone to 10,000 characters. validateState rejects the state, but the session hook successfully emits the raw invalid stage, embedded newline and oversized milestone in additionalContext. Unreal’s structured summary already validates its stage and sanitizes/bounds labels.

**Impact:** Session context can present misleading malformed state as a normal Unity summary and consume unnecessary context. Unsanitized state text crosses into the hook’s instruction-context output.

**Recommended repair and regression:** Apply a lightweight validated Unity summary contract, sanitize control characters, cap individual labels and total summary length, and label the summary unverified with a verification next step. Test malformed state and oversized/multiline labels.

**Limits:** The input file is already bounded to 2 MiB and linked state is rejected. No model instruction-following exploit was tested; this is a summary trust/formatting hardening issue.

## Coverage and cross-checks

The review continued across both engines and shared tooling after the first defects were found. The following table separates new counterexamples from areas inspected without another confirmed defect.

| Area | Work covered | Result / boundary |
| --- | --- | --- |
| Repository and packaging | Tracked/untracked distributable files, manifest version, skill/role presence, relative imports and document links, empty/malformed release bundles. | Clone complete. B09–B10 concern installer acceptance/failure behavior. |
| Install/update/preservation | Fresh install, preflight, manifests, update destinations, source/destination identities, short paths, linked entries and hardlinks. | B04, B09, B10. Previous source-overlap, reparse-source and mixed-engine fixes remain present. |
| Unity native execution | Preparation/build/test call order, process errors, lease ownership, source checks, retained receipts and Editor helper. | B02, B08. Real Unity execution remains untested. |
| Unity state/governance | Revision-safe updates, strict command options, scope decisions, requirements baselines, failures, stage/readiness logic and custom schema. | B11, B22. No rollback or approval was performed in a real project. |
| Unity evidence/delivery | Performance values, archive/directory inventories, independent installation, chronology, signing identities and publication authorization. | B01, B12, B13. No new confirmed signing or publication-authorization defect beyond the listed delivery gaps. |
| Unreal records/tasks/bugs | Transaction history, evidence construction/reading, current candidate, task completion, preserved done records and definition changes. | B03, B14–B16. Existing final-gate checks limit several impacts as described individually. |
| Unreal native adapters | Managed compile/package/Automation result parsing, fresh run folders, timeouts/cancellation paths, actual product matching and PE screening. | B06, B21. No real UBT/UAT/Automation run. |
| Unreal full inputs/rights | Local and external declared roots, plugins, engine/toolchain inputs, freshness groups and ownership-group generation. | B17. Custom build-rule discovery and actual rights review remain manual obligations. |
| Unreal typed release evidence | Required file coverage, hardware identity, prerequisites, installation, human play/feedback, package identity, optional save/online/privacy/support contracts. | B05, B07, B18. Human observations and physical-machine facts cannot be authenticated by labels alone. |
| Discovery/session/integrations | Nested project boundaries, shortened paths, local MCP metadata, hook summaries and audit output. | B04, B19, B20, B23. No live MCP connection was made. |
| Roles, skills, documentation | Engine routing, role names/fields, guidance, approval boundaries, rehearsal instructions and links. | All 13 skills and 41 roles are present. Behavioral instructions are not a separate OS permission boundary. |
| Static health | JSON/assembly definitions, TOML, YAML, JavaScript syntax/imports, PowerShell parsing, whitespace and limited secret patterns. | Checks below pass; they do not establish semantic correctness. |

Static checks rerun during this review:

- 291 repository files before adding this report; no missing regular files, empty files or unmaterialized Git LFS pointers found by the scan.
- 28 JSON/assembly-definition files, 43 TOML files, 13 YAML files, all 41 JavaScript modules and all 23 PowerShell scripts parse successfully.
- All 13 skills pass the available skill-definition validator; Unity has 20 roles and Unreal 21, with unique expected names and required fields.
- 121 relative JavaScript imports and 62 pre-existing relative Markdown links resolve.
- README/plugin version agreement and Git whitespace checks pass.
- The limited secret-pattern scan found no private-key blocks or common GitHub/OpenAI token patterns. This is not a complete secret or privacy audit.
- All 151 files in the earlier runtime/configuration hash manifest are unchanged. A separate 291-file start manifest was captured for final comparison.

The previous full 250-case regression run remains recorded in [.cache/review-2026-11-02/test-summary.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/review-2026-11-02/test-summary.json>). It was not rerun during this review because the implementation was unchanged; effort went into new counterexamples and static revalidation. Do not describe the combined evidence as 274 newly passing correctness tests: the additional 24 tests deliberately assert the defects.

## Reproduction artifacts

These probes copy only fixture/helper setup from the existing suites, then exercise the repository implementation in unique disposable projects. All mock results and payloads are explicitly marked SIMULATED. The helpers clean up their own bounded temporary directories. Real game directories and customer/user data were not used.

- Unity probes and observations: [.cache/broad-review-2026-11-02/unity-probes.mjs](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/broad-review-2026-11-02/unity-probes.mjs>); [.cache/broad-review-2026-11-02/unity-findings.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/broad-review-2026-11-02/unity-findings.json>).
- Unreal probes and observations: [.cache/broad-review-2026-11-02/unreal-probes.mjs](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/broad-review-2026-11-02/unreal-probes.mjs>); [.cache/broad-review-2026-11-02/unreal-findings.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/broad-review-2026-11-02/unreal-findings.json>).
- Installer probes and observations: [.cache/broad-review-2026-11-02/installer-probes.mjs](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/broad-review-2026-11-02/installer-probes.mjs>); [.cache/broad-review-2026-11-02/installer-findings.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/broad-review-2026-11-02/installer-findings.json>).
- Final combined probe log: [.cache/broad-review-2026-11-02/all-probes.log](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/broad-review-2026-11-02/all-probes.log>).
- Static results: [.cache/broad-review-2026-11-02/static-review.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/broad-review-2026-11-02/static-review.json>) and [.cache/broad-review-2026-11-02/powershell-parse.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/broad-review-2026-11-02/powershell-parse.json>).
- Baseline integrity: [.cache/broad-review-2026-11-02/baseline-integrity.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/broad-review-2026-11-02/baseline-integrity.json>). Final file comparison: [.cache/broad-review-2026-11-02/final-integrity.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/broad-review-2026-11-02/final-integrity.json>).
- Machine-readable consolidated findings: [.cache/broad-review-2026-11-02/review-findings.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/broad-review-2026-11-02/review-findings.json>).

From the repository root, with the installed Node on PATH:

```powershell
node --test .cache/broad-review-2026-11-02/unity-probes.mjs .cache/broad-review-2026-11-02/unreal-probes.mjs .cache/broad-review-2026-11-02/installer-probes.mjs
```

The .cache artifacts are intentionally ignored and local; they will not accompany a normal clone or package. Intermediate logs include initial harness mistakes and narrower runs. The final combined run is the authoritative 24-probe result. B20’s unavailable true file-symlink variant is explicitly excluded from dynamic coverage.

## Outstanding validation and existing design limits

These are not counted again as newly discovered defects:

1. **Actual engines:** no Unity Editor, Unreal Editor, real compilation, cook, Automation, player launch, GPU timing or scene serialization was exercised. A mocked adapter can reveal a contract gap without proving how the actual installed engine behaves. Follow the existing Unity and Unreal rehearsal documents when real-project testing is chosen.
2. **Actual clean Windows delivery:** no clean target-PC baseline, runtime installation, fresh-user playthrough, rollback, signing, store upload/download or live support observation occurred. Separate authorization and the real selected candidate/channel are still required for publication.
3. **Automation:** there is no checked-in CI workflow running the whole regression suite on repository changes. Local coverage is substantial but does not prevent a future untested release.
4. **Scale:** conservative Unreal engine/SDK/plugin hashing may be expensive on real installations. Structured state has a 2 MiB bound. Large projects/history and real-engine timings need measurement before choosing a retention/performance strategy.
5. **Declared dependencies:** source snapshots cover declared/admitted inputs; they cannot automatically discover every custom build/cook rule. A project review must identify custom dependencies and provenance.
6. **Trust:** approval flags, report actor names, physical-PC claims and behavioral roles do not authenticate people or create an independent security boundary. The counterexamples above are consistency failures within the intended cooperative workflow, not a penetration-test certification.
7. **Store transformations:** any channel that transforms the uploaded payload needs an explicit verification adapter for the actual customer-delivered result. An exact-byte package manifest cannot silently certify a transformed package.
8. **Template scope:** missing game-specific project descriptors, installed engine packages, scenes and gameplay are intentional in these starters. Do not add fabricated real-project settings just to make the repository look runnable.

References: [assets/unity-project-template/docs/rehearsal.md](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/docs/rehearsal.md>); [assets/unreal-project-template/docs/rehearsal.md](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/docs/rehearsal.md>); [REVIEW.md](<C:/Users/john doe/Desktop/EX/PikasStudio/REVIEW.md>).

## Suggested repair sequence

1. Repair B01–B03 and add permanent negative regressions before changing readiness behavior further.
2. Repair write/ownership boundaries and native operation coordination: B04–B10, B17.
3. Tighten approval, observation and completion bindings: B11–B16, B18–B19.
4. Add the narrower malformed-input protections B20–B23.
5. Convert the relevant disposable counterexamples into permanent correctness tests, then run the complete existing regression suite against the repaired implementation. A repaired test should assert rejection or correct blocking, reversing the current counterexample assertion.
6. After those checks pass and real rehearsal is chosen, exercise each engine with a minimal disposable real project and its actual Windows delivery path. Record engine-specific unknowns instead of extrapolating from the mocks.

This review covers repository structure, broad code paths and the counterexamples listed here. It cannot guarantee that every possible defect has been found. The identified failures are concrete, reproducible repair targets; the operational gaps remain explicit.
