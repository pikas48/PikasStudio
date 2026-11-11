# Actual Unreal project rehearsal — 2026-11-11

The reusable workflow is **0.24.26**. The selected test game is **PikasStudioTest 0.1.3**, a Blueprint-only UE **5.8.4** project on the owner's Windows laptop. This review extends the earlier offline/template reviews with actual installed-engine, Editor and packaged-player behavior. It validates this selected route; it is not a zero-bug or all-platform certification.

## Scope correction: the template is the product under test

PikasStudioTest is a disposable integration test bed. Its internal beta/release-candidate milestones do not determine whether the reusable template can be used to begin real Unreal development. Continuing the sample game's release checklist after validating the template route was scope drift.

The relevant outcome is that template installation, governed records, actual Editor operations, Automation, packaging and defect/recheck handling worked on the selected real Blueprint/Win64 project, and the reusable failures found there were repaired in 0.24.26. Clean-Windows prerequisite/first-launch testing remains unverified deployment coverage; it is not a requirement to install Windows or keep developing this sample game to close the current template-authoring rehearsal. Future distribution claims still need their applicable real environment checks.

The template closeout checks installation/update preservation and verifies that test-project names, local engine/input configurations and actual game state did not enter installable assets/skills. The next useful work after that is applying the template to the owner's intended Unreal project, with project-specific checks for features such as native C++ if selected. No additional sample-game features or playthroughs are required for this closeout.

Closeout result: the full 41-case installer/session suite passed 40 cases and exposed one stale version assertion pinned to 0.24.24. That assertion now validates the canonical version format, matching release notes, README, inventory and both actual installer manifests; its targeted recheck passed. The other 40 unchanged cases were not needlessly repeated. Installation, adoption, updates, user-state/custom-connection preservation, backups/conflicts, alias handling and failed-write protections are accounted for. The contamination scan found zero test-project/user-path references in installable assets/skills and no real game state or machine-local engine/input configuration in the Unreal starter. Version/inventory and whitespace checks pass. The original failure and successful recheck remain retained.

Template 0.24.26 is ready for controlled use on the verified UE 5.8.4 Blueprint/Win64 route. Native C++ and fresh-Windows deployment remain explicitly unverified routes to test when relevant to an actual project. The fixture game's release workflow is closed as current template work; it is not an instruction to continue shipping the fixture.

## Confirmed findings and fixes

1. **Generated cook-order logs caused false source drift.** UAT rewrites two known FileOpenOrder logs. The 0.24.25 repair excludes only those generated paths from authored-source identity and retains their actual run copies. Authored Build resources, custom logs and payload inventories remain covered.
2. **Stock plugin descriptors use accepted native syntax.** Thirty-four installed descriptors contain array trailing commas. The descriptor-specific reader supports BOM/array trailing commas without altering quoted values or loosening workflow JSON. Invalid/empty entries, object trailing commas and comments remain rejected.
3. **Actual UBT receipt serialization differed from the fixtures.** UBT serializes optional plugin states as a `Plugins` object array and omits it when empty; the original adapter required an in-memory dictionary name. The adapter now supports actual serialized forms and existing explicit legacy maps, while rejecting malformed, duplicate and ambiguous states. Actual compiled plugin names resolve from the Shipping receipt.
4. **Shipping packaging still included a PDB.** Project settings alone did not exclude the generic target's debug file. The managed Shipping command now passes supported `-nodebuginfo`. Actual new output has no PDB/linker symbols; Development output remains available.
5. **Intended prerequisites were not staged.** Optional boolean `stage_prerequisites` now explicitly controls supported `-prereqs`; invalid types fail before launch. Actual UE 5.8.4 stages x64 and ARM64 VC redistributables, not the legacy UEPrereq filename. Both staged files match the installed originals, with valid Microsoft signatures and version 14.50.35719.0. Bundling never ran either installer.
6. **Installed workflow copies lacked their original MIT notice.** Both installable source templates and the patched game now retain the original contributor notice. This does not make the whole game MIT-licensed.
7. **The offline player carried unused stock Editor cloud settings.** Native PAK inspection found MetaHuman Editor service credential fields matching the installed engine's defaults. The game's supported packaging section denylist removes that Editor-only section in 0.1.3. Installed engine/plugin files remain untouched; fresh PAK inspection confirms removal. No account secret values are reproduced in the review.

Preparation also caught an incomplete notice index: the archive included nested files while the first index covered only the top-level directory. The final index covers all **1,286** archive/source files with matching exact hashes. The reference archive does not imply every listed component is used. Read-only helper serialization and an occluded UI inspection were corrected without changing game assets or treating unavailable observations as passes.

## Actual validation

| Check | Actual result |
|---|---|
| Relevant reusable regression suites | 123 passed; zero failed/skipped/cancelled |
| Installer/version/hash/inventory | Passed on the updated template |
| Native Win64 Game Shipping | Passed; staged executable/library identities and source consistency verified |
| Native Automation | Both exact rehearsal CoreLoop and ContentLayout tests passed, zero test errors/warnings |
| Full inputs | 153,863 files / 14,828,968,410 bytes; 895 registry descriptors and 233 conservative stock compiled-plugin inputs |
| Native receipt dependencies | All 983 exist with bytes covered by admitted inputs; no unresolved external path |
| Actual player payload | 32 files / 639,519,243 bytes; no PDB, test assets, Nwiro software or private studio paths in inspected inventories |
| Saved content | 238 original content files and all 11 rehearsal/test assets retain expected hashes; Editor reopening and defaults verified |
| Boundaries | 12/12 actual possessed-capsule wall/corner sweeps contained; post-tick pawn alive and grounded |
| Human play | Owner completed the main run, restarted and quit; owner reports everything worked fine |
| Keyboard UI | Enter starts; Tab visibly focuses Quit and Enter quits |
| Rights/notices | Exact input groups reviewed for approved private rehearsal; owner attests Humble → Cosmos → Fab entitlement; notices retained |

Actual final native IDs: package `evidence-01ffb296-b9bb-4287-b311-8b3c3d8e3907`; Automation `evidence-69f23202-333e-45b1-9afb-5c0fe2b1cad0`. The game's `production/runs/beta-final-013-20261111/` contains the full source-bound reports, captures, receipts and final delivery/gate results. Earlier failed attempts and older candidates remain history.

## Measurement and coverage limits

The short owner run retained **3,812** presentation rows: p95 **5.9686 ms**, p99 **6.8728 ms**, maximum **1098.5779 ms**. Twenty-one memory samples show peak private memory **3845.91 MiB** over approximately **23.31 seconds**. A separate repeated warm launch showed usable foreground Start UI within an observed **6.5-second upper bound**, including an intentional six-second wait; it is not exact first appearance or cold-cache timing.

The first GPU sample ran before graphics initialization. A separate unchanged-binary/profile probe directly verified DX12 and the RTX 5080's actual LUID; the earlier owner process's adapter is inferred from that unchanged setup, not directly established by its initial empty sample. Configured rendering was 1920×1080 windowed, High (3), with Windows display scaling. These are one-laptop, short-scenario measurements, not consumer minimum-hardware, long-session memory, native physical 1080p or hitch-free claims.

The owner explicitly did not check walls; Codex supplied a separately labelled current-source Editor boundary probe. Editor Automation and Shipping human observations remain distinct. The owner's broad confirmation does not become a fabricated detailed per-count Shipping matrix or an enjoyment score. English-only persistence and supported keyboard/mouse behavior were checked; pale labels on gray buttons remain a minor visual improvement, and no formal accessibility standard was certified.

This round uses the actual installed prebuilt Blueprint path. It does not physically validate a native C++/hybrid compiler setup, other engines/platforms, online/save/purchase systems, signing or customer publication. Unity source was preserved, with only the workflow license notice added to its installable template; no real Unity Editor test is claimed here.

Clean-Windows prerequisite delivery and first launch remain unavailable because the owner has no spare PC or clean VM. No Windows installation, VM/ISO setup, runtime installation, Windows/security change, installed engine/plugin modification, Git history write, publication or sub-agent work occurred. Actual final release readiness remains separate from this local rehearsal.
