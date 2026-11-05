# PikasStudio: third full review round

Repair follow-up (3 November 2026): C01–C14 are fixed locally for version 0.24.1. All 298 regression cases pass, including 20 new cases also passing on the normal Windows PATH; see [FIXES-0.24.1.md](FIXES-0.24.1.md). The review below preserves the original pre-repair findings and evidence.

Review date: 2 November 2026. Repository: `C:/Users/john doe/Desktop/EX/PikasStudio`.
Baseline: version 0.24.0 at commit `1f93be6ffce8f92191f6685da3e6bf6e785386d9`, including all local repairs documented in BROAD-FIXES.md. The working tree was already uncommitted when this review began.

## Assessment

**14 confirmed findings: 1 P1, 9 P2 and 4 P3.** They are supported by 15 targeted counterexamples in the repaired code. The final combined probe run reproduced all 15, with no failed, skipped or cancelled probes. A passing probe here confirms undesired behavior; it is not a passing correctness regression.

The most urgent issue is a write/read size mismatch that can commit an unreadable Unreal state and defeat standard recovery. Other material gaps concern completing managed tasks, task-proof freshness, actual Unity build size, incomplete bundles, completed-release revalidation and signing consistency. Smaller malformed-input and startup issues are listed separately.

The previous repairs are preserved. Some findings extend their coverage: the empty-bundle guard is present but does not validate all imports; the Unreal PE fix does not cover Unity; the safe descriptor rejection exposes missing hook error handling; and a different local-package comparison still misinterprets short Windows paths. These are identified as follow-ups rather than represented as regressions of already passing counterexamples.

**This round is review-only. No implementation, existing tests, project state, prior reports or configuration files were edited.** Only this report and ignored local probe/audit artifacts were added. No real engine, game, signer, external service or Git write operation was used.

## Finding index

P1: repair before the affected workflow is trusted. P2: a concrete correctness/reliability issue for the next repair batch. P3: narrower validation or hardening work.

| ID | Priority | Finding | Counterexample |
| --- | --- | --- | --- |
| C01 | P1 | [Unreal can commit a state file that its own reader and recovery cannot open](#c01) | R301 |
| C02 | P2 | [Managed compile, Automation and build tasks cannot obtain the context required to finish](#c02) | R303 |
| C03 | P2 | [Unity can report shipment readiness while actual player bytes exceed the size budget](#c03) | U301 |
| C04 | P2 | [Unreal task completion does not recheck retained verification inputs](#c04) | R302 |
| C05 | P2 | [An edited Unreal task can be completed using proof for its previous objective](#c05) | R304 |
| C06 | P2 | [The installer completeness repair still accepts nonempty bundles with missing runtime imports](#c06) | I301 |
| C07 | P2 | [Unity local-package export validation still compares short and expanded Windows paths as different folders](#c07) | U306 |
| C08 | P2 | [A completed Unreal workflow can remain in “wait” after an update invalidates release approval](#c08) | R306 |
| C09 | P2 | [Unreal signing policy entry point is not bound to the entry point used by installation evidence](#c09) | R308 |
| C10 | P2 | [Unreal sealing can report success after an earlier file changes during later signature verification](#c10) | R307 |
| C11 | P3 | [Unity’s executable screen still accepts a two-byte MZ file](#c11) | U302 |
| C12 | P3 | [Both engines accept nonexistent calendar dates as valid observed/review timestamps](#c12) | U303, R305 |
| C13 | P3 | [The session hook crashes on the newly rejected descriptor boundary](#c13) | U304 |
| C14 | P3 | [Unity snapshot outputs accept NTFS alternate data streams](#c14) | U305 |

## Detailed findings

<a id="c01"></a>
### C01 — P1: Unreal can commit a state file that its own reader and recovery cannot open

**Locations:** [assets/unreal-project-template/tools/unreal/records.mjs:131](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/records.mjs:131>); [assets/unreal-project-template/tools/unreal/records.mjs:33](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/records.mjs:33>); [assets/unreal-project-template/tools/unreal/records.mjs:21](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/records.mjs:21>).

**Reproduction and observation:** Use the supported setTasks API to save a large valid task queue. The writer checks compact JSON against 2 MiB, but writes indented JSON. The probe committed 3436 tasks into a 2,594,796-byte state file while remaining below the compact-size guard. setTasks reported success. The next load failed with “Expected a bounded regular JSON file.” Approved recoverState also failed because it reconstructs and rewrites the same oversized state before trying to load it.

**Impact:** An otherwise valid write can strand the project beyond its own supported read limit. This is a failure at the size boundary, rather than the already documented fact that the system has a size limit. Normal load, state-changing commands and the standard recovery path then cannot continue.

**Recommended repair and regression:** Serialize once using the exact stored representation, check its byte size before writing either the journal event or state, and pass those verified bytes to the writer. Test just below/at/above the limit, unchanged history on rejection, and recovery from an oversized cache with a valid supported head.

**Limits:** The trigger uses a deliberately large disposable queue; no real project was damaged. Both the journal and original data remain on disk, but supported recovery cannot finish. A larger long-running receipt/index collection can encounter the same representation mismatch.

<a id="c02"></a>
### C02 — P2: Managed compile, Automation and build tasks cannot obtain the context required to finish

**Locations:** [assets/unreal-project-template/tools/unreal/run.mjs:79](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/run.mjs:79>); [assets/unreal-project-template/tools/unreal/run.mjs:128](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/run.mjs:128>); [assets/unreal-project-template/tools/unreal/studio-core.mjs:325](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:325>).

**Reproduction and observation:** Create a valid current-stage task requiring compile, automation or build evidence. Run the corresponding managed operation successfully, then finish the task with that receipt. All three variants fail. finishTask requires report.context.task_id, but the managed runner writes only target or suite context and exposes no task-ID option in its supported CLI.

**Impact:** The normal task workflow cannot complete these supported verification kinds, even after the requested engine operation passes. Editing sealed receipts is forbidden, and hand-recording those automated kinds is explicitly rejected, so neither is a supported workaround.

**Recommended repair and regression:** Accept and validate the current task identity before launch, retain it in the pre-run observation plan, and carry it through the managed result. Check task stage, kind, checks and dependencies. Add positive completion tests for compile, Automation and packaging, plus rejection of a receipt belonging to another task.

**Limits:** The operations themselves succeed. Tasks using explicitly task-bound observed reports can still finish. This is a missing connection between two supported APIs, not failure of real UBT/UAT, which was not run.

<a id="c03"></a>
### C03 — P2: Unity can report shipment readiness while actual player bytes exceed the size budget

**Locations:** [assets/unity-project-template/tools/studio/evidence.mjs:110](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/evidence.mjs:110>); [assets/unity-project-template/tools/studio/evidence.mjs:113](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/evidence.mjs:113>).

**Reproduction and observation:** Build a simulated candidate containing a 2 MiB data file, set the approved build_size_mb budget to 1, and provide the normal performance report whose build_size_mb is 1. Complete the full simulated release workflow. The actual retained player contains 2,097,182 bytes, but ready-check returns true.

**Impact:** The budget check trusts the reported number without comparing the already available candidate files. A stale, default or wrong-unit size measurement can therefore certify an objectively oversized package.

**Recommended repair and regression:** Derive the applicable player/delivery byte total from the exact candidate inventory and enforce the approved size limit independently of hand-reported performance metrics. Define installed versus compressed download size explicitly. Test extra companions, large data files and a legitimate under-budget player.

**Limits:** This is a complete readiness counterexample in a labelled fixture, not a real shipped game. Arbitrary CPU/GPU claims cannot be independently verified by a schema, but these file sizes are directly observable. The prior positive-number repair remains effective.

<a id="c04"></a>
### C04 — P2: Unreal task completion does not recheck retained verification inputs

**Locations:** [assets/unreal-project-template/tools/unreal/studio-core.mjs:83](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:83>); [assets/unreal-project-template/tools/unreal/studio-core.mjs:325](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:325>).

**Reproduction and observation:** Declare a save fixture under production, capture a valid task-bound save observation on the selected package, then change that fixture’s bytes without changing its path or the save-contract definition. finishTask still marks the task done. Its checks cover source, plan definition, candidate and task ID, but omit verification of the observation plan’s original input hashes.

**Impact:** A task can finish using a test/observation of different fixture data. Production fixtures are intentionally outside the ordinary game-source snapshot, so matching source and definition hashes do not cover this change.

**Recommended repair and regression:** Reuse the complete verification-input freshness validation already applied by milestone matching and defect rechecks. Require the original input identities to remain current at task completion. Test changed, deleted and newly required fixtures with an unchanged-path/unchanged-source control.

**Limits:** The final gate’s matching path separately checks those original inputs and can still block release. This finding concerns a false task-completion state, not a demonstrated full release bypass.

<a id="c05"></a>
### C05 — P2: An edited Unreal task can be completed using proof for its previous objective

**Locations:** [assets/unreal-project-template/tools/unreal/studio-core.mjs:68](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:68>); [assets/unreal-project-template/tools/unreal/studio-core.mjs:84](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:84>); [assets/unreal-project-template/tools/unreal/studio-core.mjs:325](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:325>).

**Reproduction and observation:** Create a pending task, record a valid task-bound vision observation, then update the same task ID to a materially different outcome and stop condition while retaining the same generic verification check ID. finishTask accepts the earlier receipt. The observation plan retains the task ID only; it does not bind the task’s semantic definition.

**Impact:** Reusing an ID after a task rewrite can transfer completion proof to work that was not checked. The recent immutable-done-record repair protects completed tasks, but this case changes a pending task before its first completion.

**Recommended repair and regression:** Capture a normalized task-verification definition before the observation and compare it at finish time, or require a new task identity for a substantive objective change once proof exists. Exclude harmless ownership/administrative notes deliberately. Test changed outcome/input/stop criteria and unchanged-note controls.

**Limits:** The history still contains both task versions; no record was erased or modified outside the public APIs. This is an omitted semantic binding, not an authentication claim.

<a id="c06"></a>
### C06 — P2: The installer completeness repair still accepts nonempty bundles with missing runtime imports

**Locations:** [scripts/install-unity-project.ps1:75](<C:/Users/john doe/Desktop/EX/PikasStudio/scripts/install-unity-project.ps1:75>); [scripts/install-unreal-project.ps1:72](<C:/Users/john doe/Desktop/EX/PikasStudio/scripts/install-unreal-project.ps1:72>).

**Reproduction and observation:** Copy an otherwise complete bundle and remove Unity tools/studio/paths.mjs or Unreal tools/unreal/records.mjs. Both installers report success because their small required-file lists still pass. Running the installed studio entry point immediately fails with ERR_MODULE_NOT_FOUND.

**Impact:** A partially damaged distribution can still be installed and labelled successful while the primary command cannot start. Rejecting an entirely empty template fixed the earlier reproduction, but does not establish completeness of a nonempty release.

**Recommended repair and regression:** Preflight a complete versioned file inventory or at least the transitive runtime import/script dependency closure. Verify the installed mandatory entry points before success without initializing a real game. Test a missing secondary module and native helper for both engines, preserving an unchanged destination on rejection.

**Limits:** This is follow-up coverage of the earlier B10 issue, not a claim that its empty-bundle test regressed. The actual local clone contains the missing files; these probes deliberately damaged copied bundles.

<a id="c07"></a>
### C07 — P2: Unity local-package export validation still compares short and expanded Windows paths as different folders

**Locations:** [assets/unity-project-template/tools/studio/package-identity.mjs:33](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/package-identity.mjs:33>).

**Reproduction and observation:** Create a project-local file: dependency, record its actual expanded physical location in an otherwise valid package export, and validate it through the shortened project root provided by this Windows TEMP environment. Validation reports “Resolved local package location differs.” The same export validates through the expanded root, and both paths identify the same physical package.

**Impact:** Actual read-only Editor package facts can be treated as stale or wrong depending on the spelling of the supplied project path, producing repeated discovery/refresh failures. The recent check-integrations path fix does not reach this separate JavaScript comparison.

**Recommended repair and regression:** Compare consistent physical directory identities while preserving the existing link/external-package rules. Cover shortened and expanded roots, an equivalent allowed alias, a genuinely different package and missing paths.

**Limits:** The failure was reproduced locally with 8.3 names. The positive control is the same export and physical directory, not an altered report. No online package query or actual Editor was used.

<a id="c08"></a>
### C08 — P2: A completed Unreal workflow can remain in “wait” after an update invalidates release approval

**Locations:** [assets/unreal-project-template/tools/unreal/studio-core.mjs:48](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:48>); [assets/unreal-project-template/tools/unreal/studio-core.mjs:336](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/studio-core.mjs:336>).

**Reproduction and observation:** Complete a full simulated Unreal release through actual structured launch approval. Add a new required Automation input through the supported routine updatePlan API. The update clears delivery/publication and final approvals, and ready-check fails, but stage remains complete and nextAction returns wait with “Approved work is complete.”

**Impact:** The guide can stop on a state whose current release obligations are no longer satisfied. It gives neither a revalidation action nor a supported next step for the changed plan.

**Recommended repair and regression:** Handle post-completion edits explicitly: require/record an intentional reopen or new work cycle before mutating governing requirements, or surface the invalidated state and its next revalidation step. Preserve the completed release history and do not infer permission to republish. Test routine mappings, engine changes and unchanged-plan retries after completion.

**Limits:** No upload occurs and publication permission is correctly revoked. This is a progress/guide inconsistency after an explicit plan-changing command, not permission to resume work merely because unrelated files changed.

<a id="c09"></a>
### C09 — P2: Unreal signing policy entry point is not bound to the entry point used by installation evidence

**Locations:** [assets/unreal-project-template/tools/unreal/signing.mjs:17](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/signing.mjs:17>); [assets/unreal-project-template/tools/unreal/release-checks.mjs:62](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/release-checks.mjs:62>).

**Reproduction and observation:** Configure the inner Game runtime executable as policy.entry_point and the sole selected signed file, leaving the root Fixture.exe launcher unchanged. The signed derivative is accepted as the current Shipping candidate. Collect and record a passed installation observation whose actual entry_point is that different unsigned root launcher. Both operations pass.

**Impact:** The signing selection can omit the executable actually used by the delivered install flow while still satisfying the selected signing workflow. Checking that the policy entry point appears in its own files list does not establish that it is the observed launch entry point.

**Recommended repair and regression:** Bind the intended candidate launch entry point during preparation and compare every final installation/customer-launch entry point with the selected signing policy. Require the actual selected launcher to have the approved trust proof, or explicitly represent an authorized unsigned-launcher exception. Retain valid direct-runtime launch configurations rather than hardcoding a filename.

**Limits:** The probe uses simulated PE images and trust callbacks, never a real signer/certificate. The confirmed issue is cross-record consistency. No claim is made that every optional executable must always be signed, or that the entire ship-ready gate was bypassed.

<a id="c10"></a>
### C10 — P2: Unreal sealing can report success after an earlier file changes during later signature verification

**Locations:** [assets/unreal-project-template/tools/unreal/signing.mjs:54](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/signing.mjs:54>); [assets/unreal-project-template/tools/unreal/signing.mjs:72](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/signing.mjs:72>); [assets/unreal-project-template/tools/unreal/signing.mjs:73](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/signing.mjs:73>).

**Reproduction and observation:** Verify a copy containing two signed executables. During verification of the later file, mutate a previously verified file, modelling a concurrent payload writer. The sealer returns ok:true and registers a passed derivative. Selecting that derivative then fails the image/proof check. The later inventory is recorded without comparison against the earlier verified inventory.

**Impact:** The sealing operation can return a false success and leave a newly registered candidate that cannot be selected. Detection is deferred to another command rather than retaining the concurrent change as a failed sealing attempt.

**Recommended repair and regression:** Re-inventory and compare the complete payload with the exact verified path/hash set before registering the signing pass and derivative. Use that stable inventory for the derivative. Preserve a failed attempt when any earlier file changes. Test an earlier selected file and an unselected companion changing during a later verification.

**Limits:** The downstream candidate check correctly fails closed; this is not a final release bypass. The controlled verifier callback models external concurrent writes, not a claim that the real Windows read-only verifier itself modifies files. Unity already has an explicit post-verification inventory comparison.

<a id="c11"></a>
### C11 — P3: Unity’s executable screen still accepts a two-byte MZ file

**Locations:** [assets/unity-project-template/tools/studio/evidence.mjs:72](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/evidence.mjs:72>).

**Reproduction and observation:** Create a simulated build whose executable bytes are exactly MZ. The otherwise normal BuildReport/receipt is accepted by fresh Unity build validation. There is no complete PE header, x64 optional header or section table.

**Impact:** The format screen cannot reject a truncated/corrupt Windows executable beyond its first two magic bytes.

**Recommended repair and regression:** Use a bounded structural Windows x64 PE parser, with complete header/section bounds and supported executable characteristics. Share a tested contract with the improved Unreal parser where practical, without creating a cross-engine installation dependency.

**Limits:** This is the remaining Unity counterpart of the earlier Unreal PE hardening issue. Real player/human evidence is separately required; no playable build or release bypass was demonstrated with the two-byte file.

<a id="c12"></a>
### C12 — P3: Both engines accept nonexistent calendar dates as valid observed/review timestamps

**Locations:** [assets/unity-project-template/tools/studio/verification.mjs:4](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/verification.mjs:4>); [assets/unity-project-template/tools/studio/lib.mjs:44](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/lib.mjs:44>); [assets/unreal-project-template/tools/unreal/contract.mjs:12](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unreal-project-template/tools/unreal/contract.mjs:12>).

**Reproduction and observation:** Use 2026-02-30T00:00:00Z as Unity concept-review reviewed_at, or as the rights review date in an otherwise valid Unreal rights observation. Both fresh records pass. Date.parse normalizes that nonexistent February date into March instead of rejecting it, so the regex/finite-date checks are insufficient.

**Impact:** Malformed audit dates can be accepted and silently acquire a different calendar meaning. This also falls short of the repository’s statement that impossible review dates are rejected.

**Recommended repair and regression:** Validate calendar components using a strict timestamp parser or a UTC component round-trip, then apply the existing chronology/future checks. Test month lengths, leap years, overflow days/times and valid fractional UTC precision in each relevant ingress path.

**Limits:** The date is deliberately in the past so future-date guards do not obscure the calendar error. No valid approval or actual observation is authenticated by timestamp syntax alone.

<a id="c13"></a>
### C13 — P3: The session hook crashes on the newly rejected descriptor boundary

**Locations:** [scripts/session-context.mjs:47](<C:/Users/john doe/Desktop/EX/PikasStudio/scripts/session-context.mjs:47>); [scripts/session-context.mjs:33](<C:/Users/john doe/Desktop/EX/PikasStudio/scripts/session-context.mjs:33>).

**Reproduction and observation:** Create a nested .uproject-looking junction marker and invoke the session-context hook from that directory. The shared finder correctly rejects the malformed boundary, but its exception occurs before the hook’s recovery try/catch. The hook exits nonzero with a stack trace and produces no JSON context.

**Impact:** A malformed/unsupported project marker causes startup context handling to fail instead of returning the bounded diagnostic and recovery guidance used for damaged state files.

**Recommended repair and regression:** Catch discovery errors at the hook boundary and emit safe, bounded recovery context without falling back to an ancestor project. Cover linked/nonregular and multiple/ambiguous descriptor cases as appropriate.

**Limits:** The earlier unsafe ancestor write is fixed and stays fixed. This is failure handling around that rejection, not a regression of the write boundary or a claim that the whole application cannot start.

<a id="c14"></a>
### C14 — P3: Unity snapshot outputs accept NTFS alternate data streams

**Locations:** [assets/unity-project-template/tools/studio/paths.mjs:7](<C:/Users/john doe/Desktop/EX/PikasStudio/assets/unity-project-template/tools/studio/paths.mjs:7>).

**Reproduction and observation:** Create production/round3-output.json with known content, then request snapshot output at production/round3-output.json:hidden. The command reports success, the base file is unchanged, and the snapshot exists in the named NTFS stream. The generic relative-path guard does not reject colon/stream syntax.

**Impact:** A supposed portable file artifact can live in hidden stream data that ordinary directory inventories and normal Git/file copies do not represent as a separate file. The canonical-path rules are inconsistent with the stricter delivery helpers.

**Recommended repair and regression:** For this Windows-only workflow, reject alternate-stream syntax in project-relative paths before any output is created. Apply the same canonical path policy to command outputs, receipt artifacts and native wrapper paths, with a regression that preserves the original base file.

**Limits:** This did not escape the project or modify an outside file. It is a portability/canonical-file hardening issue; no arbitrary external write or secret exfiltration is claimed.

## Scope and coverage

The review continued across both templates after confirming the first defects. It included cross-checking repaired invariants, fresh counterexamples, unchanged-code verification, and static validation of the distributable files.

| Area | Review coverage and result |
| --- | --- |
| State/history/recovery | Unreal serialization limits, journal/state agreement, restoration, pending and completed work, approval/revalidation behavior. C01 and C08. Unity preparation/recovery guards remain present. |
| Tasks and verification | Managed-result task context, retained fixture bytes, task definition changes, candidate matching, task dependencies and immutable done records. C02, C04, C05. The prior candidate/done-record fixes are retained. |
| Native adapters/builds | Invocation/result contracts, source/tool/output identity, compile reuse, packaged-player identity, PE screening and size budgets. C03 and C11. Actual engine behavior remains outside dynamic coverage. |
| Delivery/signing | Complete payload inventories, installation identity/chronology, current-candidate binding, signer policy and cross-file stability. C09 and C10. Later candidate selection correctly catches the sealer’s concurrent-mutation case. |
| Install/update | Metadata preflight, mandatory files, transitive runtime availability, preservation of edits, separate copied bundles. C06. The local clone itself is complete. |
| Paths/discovery/hooks | Short/physical Windows paths, local package exports, descriptor boundaries, audit outputs and portable file identities. C07, C13, C14. The earlier outside-hardlink/ancestor-write counterexamples remain guarded. |
| Input/rights contracts | Declared save/test fixtures, project/engine/plugin/toolchain input coverage, ownership groups and rights dates. C04 and C12. Custom build-rule discovery and real rights decisions remain manual. |
| Parsers/configuration | JSON/assembly definitions, TOML, YAML, schemas, JavaScript imports/syntax, PowerShell parsing, XML/ZIP handling and limited secret patterns. Static checks pass. NUnit disables DTD/entity resolution; archive/path checks and their known limits were considered. |
| Guidance/roles/skills | Engine routing, completion/reopen guidance, role fields, supplied skills, documentation and links. All 13 skills and 41 role definitions remain present. No specialist or live MCP activation was performed. |

The latest static scan before adding this report covered **293 repository files**. It passed parsing of 28 JSON/assembly definitions, 43 TOML files, 13 YAML files, all 41 JavaScript modules and all 23 PowerShell scripts. All 13 skills passed the available validator; required fields and names in 41 roles were checked. All 124 relative imports and 67 existing relative document links resolved. README/plugin version agreement and Git whitespace checks passed. The limited secret-pattern scan found no matches; this is not a complete secret/privacy audit.

The complete **278-case regression suite** was already passed against this same implementation in the preceding repair round. It was not rerun wholesale during this review: the saved hashes of all 154 non-Markdown implementation/test files are compared with the reviewed tree, and the full 293-file start manifest is checked for review-time changes. New effort went into failure cases outside that suite. The 278 passing cases and the 15 confirming-defect probes must not be added together as 293 newly passing correctness tests.

## Reproduction and audit artifacts

The harnesses reuse current fixture/helper setup, not the original pre-repair fixtures. Every engine tool, player image, signature callback, observation and approval is labelled SIMULATED. Each project is isolated under the OS temporary directory with bounded cleanup checks. The size-boundary probe only stranded its disposable project.

- Unity: [.cache/review-round3-2026-11-02/unity-probes.mjs](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/review-round3-2026-11-02/unity-probes.mjs>) and [.cache/review-round3-2026-11-02/unity-findings.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/review-round3-2026-11-02/unity-findings.json>).
- Unreal: [.cache/review-round3-2026-11-02/unreal-probes.mjs](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/review-round3-2026-11-02/unreal-probes.mjs>) and [.cache/review-round3-2026-11-02/unreal-findings.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/review-round3-2026-11-02/unreal-findings.json>).
- Installers: [.cache/review-round3-2026-11-02/installer-probes.mjs](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/review-round3-2026-11-02/installer-probes.mjs>) and [.cache/review-round3-2026-11-02/installer-findings.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/review-round3-2026-11-02/installer-findings.json>).
- Final combined run: [.cache/review-round3-2026-11-02/probes.log](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/review-round3-2026-11-02/probes.log>). Narrower/intermediate attempts remain separate; they are not the final result.
- Consolidated findings: [.cache/review-round3-2026-11-02/findings.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/review-round3-2026-11-02/findings.json>). Static results: [.cache/review-round3-2026-11-02/static-review.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/review-round3-2026-11-02/static-review.json>) and [.cache/review-round3-2026-11-02/powershell-parse.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/review-round3-2026-11-02/powershell-parse.json>).
- Start/final integrity: [.cache/review-round3-2026-11-02/baseline-hashes.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/review-round3-2026-11-02/baseline-hashes.json>) and [.cache/review-round3-2026-11-02/final-integrity.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/review-round3-2026-11-02/final-integrity.json>). Prior complete suite: [.cache/fixes-2026-11-02/test-summary.json](<C:/Users/john doe/Desktop/EX/PikasStudio/.cache/fixes-2026-11-02/test-summary.json>).

Reproduce from the repository root using the installed Node:

```powershell
node --test .cache/review-round3-2026-11-02/unity-probes.mjs .cache/review-round3-2026-11-02/unreal-probes.mjs .cache/review-round3-2026-11-02/installer-probes.mjs
```

These .cache files are intentionally ignored local audit material; a normal clone will not include them. The final report is a normal untracked repository document.

## Repair order and remaining uncertainty

1. Fix C01 with a representation-accurate limit and a safe boundary/recovery regression.
2. Connect managed task evidence and bind complete current task/fixture definitions: C02, C04, C05.
3. Enforce objective package constraints and cross-record signing consistency: C03, C09, C10.
4. Finish bundle completeness, physical path comparison and post-completion update behavior: C06–C08.
5. Add the smaller structural/date/path/hook protections C11–C14, then convert these probes into correctness regressions and run the complete suite against the repairs.

Real Unity/Unreal compilation, imports, cook output, SDK selection, C# API compatibility in an actual Editor, player behavior, clean-PC prerequisites, GPU/performance data, true certificate trust and customer downloads remain unperformed. The mock PE/signature cases establish validator behavior only. The protected history is a cooperative integrity mechanism, not independent authentication of a writer with unrestricted file access.

The previously documented CI gap, conservative full-input hashing costs, state/history scaling, custom dependency discovery, real license/provenance review, channel transformation adapters, and manual human acceptance remain operational/design limits. They are not counted again as new defects. The size mismatch C01 is distinct from merely having a documented bound. No true file-symlink permission was available; junction and NTFS stream cases were exercised on this Windows account.

This is a broad engineering review with concrete counterexamples, not a guarantee that every defect has been found. All C01–C14 findings remain open after this review-only round. Prior repairs and their recorded test results are documented in [BROAD-FIXES.md](<C:/Users/john doe/Desktop/EX/PikasStudio/BROAD-FIXES.md>).
