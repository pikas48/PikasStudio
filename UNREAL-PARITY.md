# Unreal workflow implementation status — 0.24.24

Updated 2026-11-05. Unity and Unreal are independent engine choices in the same
template. Equivalent goals do not mean sharing game state, requiring both
engines, or importing Unity tools into an Unreal game.

## Implemented

| Area | Unreal implementation | What still requires actual project evidence |
|---|---|---|
| Idea-first guidance | Thirteen engine-specific skill routes; beginner-friendly lead; project creation before installation | The actual idea, approved scope and real project |
| Installation | Explicit preview/install; preserve local edits/connections/conflicts; reject engine ambiguity, source/game overlap and linked sources/destinations | Chosen game/project-PC compatibility |
| Progress and recovery | Unreal-only structured state/schema 1, revision checks, hash-chained history, explicit adoption and approved exact-head recovery | Actual user decisions; no fabricated historical approvals |
| Next task | Stage-aware dependency queue, task-specific completion proof, failures/bugs first, completion waits | Implementing the task and checking the game |
| Scope and milestones | Idea-to-shipment gates, approved slice finish line, affected-stage reopening, routine mapping updates without product reapproval | Real observed results and separate user milestone approval |
| Source/dependencies | Source schema 2; portable file identities; selected engine resources, effective Game plugins, registry, SDK/tools and admitted external roots | Review actual build/cook rules and declare other inputs |
| Build/test processes | Native UBT compile, Editor Automation JSON, UAT package adapters; retained command/logs/results; timeout/cancellation/interrupted-run recovery | Installed tool help, actual CLI conventions and real engine execution |
| Build identity | Actual target/version/Win64/x64/Game/Shipping checks and matched runtime bytes; wrapper/renamed Blueprint executable handling | A functional packaged game, not just valid file headers |
| Other evidence | Preplanned source/definition/candidate/fixture binding; immutable retained copies; explicit failures and matching rechecks | Honest actual measurements, observations and human feedback |
| Bugs | Stable definitions, exact fresh rechecks, no critical/blocker waiver, candidate-bound expiring major exceptions | Actual bug reproduction and fixes |
| Product checks | Selected feature/content IDs and source mappings; hardware/budgets, languages, accessibility, rights groups and human journey | Actual content, real PCs, rights review and real human play |
| Optional systems | Selected saving/version/policy/copied fixtures, online, purchases, privacy and live support checks | Approved test services/data; observed results, no production-account mutation |
| Signing | Authorized separate copy; unchanged PE image checks; actual Windows trust/publisher/timestamp validation; derivative candidate | Separately authorized actual signing/certificate and trusted verification |
| Delivery/install | Exact ZIP/directory manifests; actual expanded bytes; separate installed-file identities and clean-Windows prerequisite reports | Actual clean baseline, delivered runtimes, first launch and normal-user play |
| Clean-PC tools | Standalone Windows PowerShell 5.1 file collector; optional Node alternative | This collector does not install or launch the game |
| Handover/publication | Valid shipment-ready stopping point; separate current candidate/delivery/channel grant; every channel's actual customer verification | Actual separately authorized store work and customer download |
| Live/completion | Offline completion; selected live support period anchored to actual customer verification; fresh final-prerequisite checks | Actual observation period, incident findings and support handover |
| Editor integrations | Native/Nwiro setup guidance and compatibility checks; one-writer lease for cooperating tools | Actual connection/project/tool verification; no automatic integration install |
| Specialists | Twenty-one optional studio/Unreal roles, inherited permissions and lead fallback | Delegation needs authorization and availability |

Operational state is **not seeded in the template or created on project open**.
Codex prepares a real plan and explicitly initializes/adopts in the chosen game.
Existing Markdown remains readable history/context; once initialized it cannot
override structured progress or conceal corruption. The session hook only reads
a summary, labels it unverified and directs integrity checks; it runs no engine.

The implementation is self-contained under
[tools/unreal](assets/unreal-project-template/tools/unreal/README.md).
The installed [operating guide](assets/unreal-project-template/docs/unreal-governance.md)
explains actual use. The Unity template implementation is unchanged by this batch.

## Limits and remaining project-dependent work

- **Real-engine rehearsal is deferred at the user's request.** Disposable tools
  emit synthetic engine reports and PE fixtures; simulated reports are labelled
  as such. No actual Unreal project, installed engine/toolchain discovery, live
  MCP connection, working packaged game, physical-hardware measurement, clean-PC
  runtime installation, signed commercial build or store upload was exercised.
  Follow [the rehearsal](assets/unreal-project-template/docs/rehearsal.md) when chosen.
- Tool configuration records actual executable/DLL paths and retained installed
  help. Native argument conventions and Blueprint/installed-engine variations
  must be verified against that actual engine. A tool path is not independent
  authentication of a vendor binary.
- Full source mode is conservative **declared input coverage**, not automatic
  discovery of arbitrary Build.cs logic, action graphs, global build settings,
  environment variables, custom cook hooks or every Editor-only cook dependency.
  Review those on the game, admit extra files/libraries and review shipping rights.
  Engine-size hashing can be expensive. No persistent mtime-only hash shortcut
  is used. Source-schema-1 reports remain history and need fresh captures.
- Binary asset semantics and actual cooked content are verified through the
  real Editor/player and explicit reviews, not a universal .uasset/.pak parser.
  Current Automation parsing rejects skipped cases; choose a suitable suite.
- The Editor lease coordinates cooperating workflow/MCP writers. It does not
  intercept every external Editor mutation or discover every running Editor.
  Save/close the actual Editor before operations that need exclusive access.
- Reports retain accountable observers, inputs, times and proof; scripts cannot
  establish that an observer played or made a valid legal judgment. Real
  human-play and actual rights review remain required.
- ZIP/directory delivery and byte-identical customer payloads are supported.
  Store DRM, installers or Microsoft Store/MSIX processing that transforms the
  payload needs an explicit reviewed adapter and new candidate/verification
  model. Do not pretend transformed bytes match the original.
- Signing validates individual Authenticode PE files under the selected policy.
  Catalog-only/nonstandard signing, moving old trust-proof paths between PCs and
  new publishers need a reviewed policy/fresh verification; no certificate is
  purchased and no signing/upload command runs automatically.
- Current live release support is checked, and all history is retained. There is
  no separate automatic registry scheduling obligations for several old releases
  across patches/reopening. Record those duties explicitly in live-operations
  notes; do not claim all advanced Unity recovery/support features are identical.
- State is bounded to 2 MB, with delta history events. A very large game/history
  may need a deliberate tested archival/schema extension; do not reset progress
  or delete evidence to work around limits.

These limits are not hidden successful checks. Codex explains the next actual
missing requirement and continues ordinary development; publication is never
inferred from a plan or template test.

## Verification

The fixture suite covers initialization/adoption, independent installation,
record integrity/recovery, queue/dependency rules, scope changes, genuine-shaped
raw result parsing, failures/retries/interruptions, source/plugin/SDK/external
drift, wrapper/renamed runtimes, delivery/installation and signed-copy invariants.
It also rehearses simulated concept-to-handover-to-offline completion and selected
save/online/purchase/privacy/multi-channel-to-live completion.

Both template installers and read-only session context are tested independently.
All thirteen skills, JSON, JavaScript, TOML, PowerShell and relative links are
validated. See [REPAIR-NOTES.md](REPAIR-NOTES.md) for final counts and release scope.

## Primary references used for the engine adapters

- [Epic Automation results](https://dev.epicgames.com/documentation/unreal-engine/review-test-results-in-unreal-engine)
- [Epic command-line Automation](https://dev.epicgames.com/documentation/unreal-engine/run-automation-tests-in-unreal-engine)
- [Epic target receipt fields](https://dev.epicgames.com/documentation/en-us/unreal-engine/API/Developer/DesktopPlatform/FTargetReceipt)
- [Epic build/cook/package operations](https://dev.epicgames.com/documentation/unreal-engine/build-operations-cooking-packaging-deploying-and-running-projects-in-unreal-engine)
- [Epic native MCP](https://dev.epicgames.com/documentation/unreal-engine/unreal-mcp-in-unreal-editor)
- [Nwiro installation](https://docs.nwiro.ai/installation)

Recheck current sources on the project PC; documentation is not observed
installed-version or project-compatibility evidence. Commits/pushes remain under
the user's control.
