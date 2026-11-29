# Unreal: guide the game from its idea to delivery

This is Unreal's own workflow. It runs without Unity, Unity project files or
Unity's state/evidence tools. Codex maintains the technical records and chooses
one useful next step. Explain results casually; ask the beginner about the game,
scope, spending, data, accounts and release decisions, not implementation forms.

## Start, resume or adopt

1. Understand the idea and smallest complete player loop. If no project exists,
   guide its creation with approved tools. Confirm the actual selected engine,
   Blueprint/C++/hybrid project, targets and Windows needs. Check current engine,
   toolchain and optional MCP information using canonical sources; unknown
   latest/support information stays unknown. Suggest missing tools and compatible
   choices. Installation, upgrades and paid integrations need authorization.
2. Read `production/unreal-studio-state.json` if it exists. Run `status` and
   `next` through `tools/unreal/studio.mjs`. Damaged records go through recovery;
   do not fall back to a reassuring Markdown summary or initialize over history.
   If protected history is intact but the current plan has invalid fields, `next`
   reports `repair-plan`. Codex corrects the plan through `update-plan`; actual
   scope/hardware changes still need approval and the exact current revision.
   Do not reset history or relabel old proof to repair a plan field.
   Plans cannot use `constructor` or `__proto__` as object field names, including
   inside extra metadata or arrays. Those words remain valid text values or IDs.
   Intact older plans with these fields can be corrected through `update-plan`;
   earlier journal bytes stay unchanged and unsafe journal paths remain blocked.
3. Without structured state, maintain the existing Markdown context and prepare
   a real plan from `production/unreal-plan.example.json`. Replace its examples
   from the actual project and approved/proposed game decisions; remove
   `example_only` only after doing so. Codex handles these fields.
4. Initialize a fresh project at concept. Populated Markdown needs deliberate
   adoption: preserve the actual reviewed stage with `--adopt --stage STAGE`
   and the user's approval. Existing notes are backed up and remain untouched.
   Earlier progress is historical context until revalidated; adoption does not
   automatically certify old builds, tests or approvals.

Commands below are for Codex, run from the game root with Node 20+. Add
`--project PATH` when necessary. They never install an engine or publish a game.

```text
node tools/unreal/studio.mjs initialize --plan production/my-game-plan.json
node tools/unreal/studio.mjs status
node tools/unreal/studio.mjs next --engine-root ACTUAL_ENGINE_ROOT
node tools/unreal/studio.mjs validate
```

Package review rejects known private studio directories (`.codex`, `.agents`)
and `unreal-studio-state.json` regardless of capitalization, matching Windows
file identity. It preserves the actual delivery manifest names. This check
complements the required actual credentials/development-data exposure audit.

Directory and ZIP payloads require portable Windows components: no trailing
dot/space, Windows-invalid/control characters, reserved device names or components
over 255 UTF-16 code units. Empty folders follow the same rule. Leading-dot
folders, internal spaces and ordinary Unicode remain supported. A rejected
package needs corrected output and fresh checks; preserve its failed records.
Actual installation-path length and customer long-path policy still need testing.

The standalone PowerShell collector reads and writes UTF-8 JSON, preserving
ordinary Unicode names consistently in PowerShell 7 and built-in Windows
PowerShell 5.1. Copy the selected manifest unchanged; file inspection still does
not establish actual player behavior or clean-environment prerequisites.

All approvals use `--confirm-user-approval --approver NAME --reason TEXT` only
after actual authorization. The flag records consent; it does not authenticate
the user. Do not invent consent or treat a template/test fixture as evidence.

## Lead the next task

Follow concept → preproduction → prototype → vertical-slice → production →
alpha → beta → release-candidate → ship-ready → shipment-ready. The scope,
acceptance, hardware and budgets come from the actual plan and
`production/definition-of-done.md`. The approved slice preserves the finish line.

Use `set-tasks --file FILE --revision N` to maintain a small dependency-ready
queue. Each task has an ID, stage, owner, inputs, allowed paths, concrete outcome,
verification kind/check IDs and stop condition. `finish-task --id ID --evidence
ID_A,ID_B --engine-root ROOT` needs matching fresh proof. Completed records stay
unchanged; create a bounded follow-up for new work. Failed checks and unfinished
engine runs take priority. Keep one Editor writer, including MCP work; acquire
and release `editor-lock` with the actual owner/token. Save/close the Editor
before native batch operations unless its supported operation is explicitly safe.

Use `update-plan --plan FILE --revision N` for routine test and source mappings.
Those do not require product approval. Product/budget or engine/project-type
changes require authorization. Codex selects and explains affected milestones
with `--affected-gates`; mandatory affected stages cannot be omitted. Unaffected
milestones remain history. Scope updates preserve earlier baselines and suspend
affected approvals. Candidate/delivery changes renew final approvals and revoke
old publication permission, including when returning to an older choice.

Automation coverage names are exact test identities. Do not put commas, plus signs, semicolons, double quotes or newlines in a name: the managed runner embeds names in the Editor's console-command language. Intact older plans with unsafe names need a routine `update-plan` repair at the current revision before execution; preserve history and collect real affected checks after correcting the names.

If a managed process cannot create its stdout/stderr logs before launch and the evidence recorder remains writable, the attempt retains an honest failed receipt, the command and any readable partial log. No engine is reported as having run. Fix the underlying file access/storage problem and use the ordinary matching failed-attempt retry. If storage also prevents recording that failure, inspect the unfinished attempt through the existing approved recovery procedure.

## Actual engine runs

Prepare `production/engine-tools.local.json` from the corresponding example on
the project PC. Record actual executable/DLL paths, real target receipt locations
and retained installed-tool help. Launch native executables with argument arrays;
no shell snippets or preset SDK/version assumptions. Use the actual engine's
help and project/engine files to identify UBT, AutomationTool and Editor tools.

```text
node tools/unreal/run.mjs compile --config production/engine-tools.local.json
node tools/unreal/run.mjs automation --config production/engine-tools.local.json
node tools/unreal/run.mjs package --config production/engine-tools.local.json --configuration Shipping
node tools/unreal/studio.mjs candidate --id ACTUAL_PASSED_BUILD_RECEIPT
```

Managed Shipping packaging explicitly excludes debug symbols with UAT's
`-nodebuginfo`. Set the optional boolean `stage_prerequisites` to `true` in the
actual PC's engine-tool configuration only when runtime installers should be
bundled; this passes the installed UAT's `-prereqs`. Its default is false.
Bundling does not run installers or prove first launch on clean Windows. Inspect
the actual output instead of assuming a prerequisite filename from an older
engine version. Keep `PikasStudio-LICENSE.txt` with installed workflow source.

With full input resolution enabled, every managed command uses the actual
executable and launcher files recorded in `production/engine-tools.local.json`.
An alternate `--config` can point to the same physical files. The run checks
their hashes against the pre-run snapshot. A retained command with different
tool hashes needs a fresh managed run before it can support approval.

Runs retain their real command, stdout/stderr, pre-run source/requirements,
actual target receipts or Automation JSON, post-run comparison and passed/failed
outcome. Empty, missing, malformed, skipped-required, failed or incomplete test
results cannot pass. Actual Win64/x64 Game Shipping metadata and matched staged
runtime bytes are required for final builds. Blueprint staging may rename an
engine executable; its actual bytes still must match. The actual player root is
selected inside any Windows archive wrapper, with an explicit verified
`package_subfolder` when ambiguous. No compile or package result proves play.

Inspect native cooked-container listings and staged INI files as well as loose
payload names. Stock plugin config can carry Editor cloud-service settings,
including credential fields, into a player. Distinguish installed public/default
values from project-specific secrets without printing values. Remove unused
Editor-only sections through the project's supported packaging denylist, then
inspect a fresh package and verify the actual game still works. Do not alter
installed engine/plugin source or globally strip settings used by the game.

An executable target product must clear the PE DLL flag, even when its filename
ends in `.exe`. Actual dynamic-library products retain DLL support. This is a
structural role check; actual launch and player observations remain required.

Use `--recheck-of ID_A,ID_B` on managed retries. Successful matching retries
resolve those failures; failed retries retain every attempt. `--retry-runs IDS`
handles explicitly closed interrupted attempts. After a crash, inspect outputs
and actual process ownership. `close-run`, lease recovery and `recover-state`
require authorization; a recycled process ID after restart is not its old owner.
Never kill an unrelated process or silently turn an interrupted run into a pass.

## Source and dependency coverage

Basic source snapshots are useful during early work. Before final review,
configure and enable `production/unreal-inputs.local.json` from its example.
It needs an actual Game Shipping target receipt with effective plugin facts,
the selected engine and explicit external/toolchain admissions. A preliminary
build can establish that receipt. Blueprint projects can use the installed
prebuilt path with no owned native modules; native edits require the native
toolchain path. Do not install a compiler just because another project used one.

Full mode conservatively hashes the declared project inputs, selected engine
code/config/content/shaders/binaries/build resources, effective plugins,
plugin descriptors, SDKs and selected native tools. It can be expensive for a
large engine/game. Review actual build rules, SDK selection, external library
inputs and runtime dependencies; declarations alone do not prove completeness.
Admit extra native dependencies as explicit toolchain inputs and review their
shipping rights. Resolve ambiguous/unsupported plugin facts before approval.
New plugin compilation can legitimately change prebuilt binary inputs and need
a fresh matching run. Nothing outside admitted roots is modified by inspection.

These `.local.json` files describe that PC. Recheck them on another PC; do not
copy old paths or connection claims as observed facts. Source identities use
portable labels/content hashes. Source schema 1 snapshots remain history and
need a fresh schema 2 snapshot; Unity schemas and records are unchanged.

## Observed checks and bugs

Use `plan-observation --file SPEC --engine-root ROOT` before the check, then
`verification-inputs --observation-plan PATH` for actual expected identities.
This returns inputs, never passing results. Retain a report and real artifacts,
then use `record-observation --file REPORT --engine-root ROOT`. Reports carry
kind, actual method/observer/environment, original times, planned context,
observed check IDs/results/descriptions and artifact paths. Use the actual
contract in `tools/unreal/contract.mjs` and `release-checks.mjs` for its details.

- Feature/content checks bind acceptance IDs to actual declared source files.
- Performance/hardware checks use measured values and actual physical PC/settings
  matching the selected profile. A clean VM is not real hardware evidence.
- Rights reviews cover actual source/plugin groups, current input hashes and
  retained reviewed proofs. A tool cannot grant legal rights.
- Human slice/journey checks require actual human attestation and feedback on
  clarity, enjoyment, completeness, blockers and follow-up. Editor tests and AI
  UI observations cannot be relabelled as human play.
- Save checks bind the version/policy/copied-fixture contract. Never use original
  player saves. Select a positive `version`, `supported_versions` including it,
  concrete `backup_policy`, `migration_policy`, `recovery_policy`, `rollback_policy`
  and named project-relative copied/synthetic `fixtures` with `id` and `path`.
  Every declared fixture needs retained proof. Fixture and relevant bug-definition
  drift invalidates a run.
- Clean-Windows prerequisite reports use distinct component IDs and Boolean
  `available` observations in their `before` and `after` inventories. A
  required runtime supplied by Windows may be marked `provided_by_os: true`
  with the OS identified as its source. Other required runtimes must be absent
  before delivery. Record the exact required version in `runtime_components`
  and the actual matching version in `after`.
- Selected online/purchase/privacy checks use approved test environments and
  retained real observations. Offline games need none of those systems.

Use `set-defects --file FILE --revision N` for stable IDs, observed descriptions,
severity and exact verification kind/check IDs. `resolve-defect` needs a fresh
matching recheck. Blocker/critical defects cannot be accepted. A major exception
needs explicit approval, exact candidate, workaround and future expiry; it never
waives a mandatory failed check. Include unresolved known issues in delivery.

## Deliver, approve and optionally publish

1. Review the exact current Shipping candidate. If signing is selected, use
   `signing.mjs configure` and authorized `prepare`, sign only the separate copy
   through a separately authorized method, then `seal`. Both bootstrap and actual
   target executables are covered; image changes, wrong publishers, missing trust
   or timestamps fail. Select the verified derivative and repeat affected checks.
   Sealing verifies with Windows; it never purchases a certificate or signs files.
2. Use `delivery.mjs package --engine-root ROOT --format zip|directory`, then
   `select --id ID`. The actual directory/expanded ZIP must match the candidate.
   Existing outputs and original candidates are preserved. ZIP inspection does
   not extract unsafe entries. Source, artifacts and approvals stay bound.
3. Apply `docs/unreal-engine.md`: clean Windows prerequisites/first launch,
   independent installed-payload identity, normal-user play, actual hardware,
   selected languages/accessibility, full human journey, credits, known issues
   and support/rollback. Missing checks remain blocked, with one practical next
   action explained. A new folder/profile on the development PC is not clean.
4. Copy the portable delivery manifest and `player-inventory.ps1` to the approved
   clean environment. That collector uses built-in Windows PowerShell 5.1;
   no Unreal/Node/SDK installation is needed that could mask prerequisites.
   Its `-Manifest -Artifact -Install -Source -EntryPoint -EnvironmentId -UserData
   -Out` values identify actual paths/data. Import the fresh JSON as an artifact;
   file inspection alone does not establish first launch or human behaviour.
   The collector and delivery manifest record a hashed Windows installation
   identifier so paths from a different PC are interpreted there. Legacy
   records without that identifier keep the earlier path checks. If those
   checks conflict on a clean PC, prepare a fresh delivery and capture a new
   report with the updated collector.
   Run that reviewed helper with Windows PowerShell. If process policy is needed,
   `powershell.exe -NoProfile -ExecutionPolicy Bypass -File PATH` applies only to
   that invocation; never change the machine/user execution policy. The internal
   ownership/signature helpers likewise use only invocation-scoped policy.
5. Use `gate-check`, `approve --gate STAGE`, and final `ready-check`, with the
   actual engine root. Earlier release prerequisites are rechecked at shipment,
   launch and live completion. Shipment-ready offers handover or a publication
   decision; it uploads nothing. `begin-launch` records separately authorized
   exact candidate/delivery/channels. Verify the actual customer download/install
   for every channel before launch completion. Offline games then complete;
   selected live services also need an actual completed support period/handover.

At complete, report the approved result and wait for a new request. On damaged
state use `recovery-plan`; approved recovery backs up damage and restores only
the latest complete hash-checked history. Evidence retirement preserves originals
and requires fresh rechecks. Never reset history, revive old publication grants,
or use a fixture's pass as evidence that a real game runs or can be shipped.


## Verification consistency and portable provenance

Runtime task completion requires evidence for the currently selected candidate. Completed task records stay immutable; use a follow-up task for a new completion. Bug resolution requires the current verification definition, including newly selected fixtures. Feature/content proof must cover the complete declared path/hash set. All admitted inputs, including project-local additional roots, receive an ownership-review group. Hardware profiles and prerequisite baselines must consistently identify Windows.

System check IDs are reserved in both plans and incoming reports. The recorder validates the final assembled report before indexing it. Rejected reports cannot create an unreadable registered receipt.

A managed compile may reuse unchanged products only when a previous successful managed compile binds those exact receipt/product identities to the same source and tool identity. Changed source with untouched old output is blocked. Rebuild to establish fresh output provenance when no such binding exists; this is deliberately conservative for installed-engine no-op builds and needs real-engine rehearsal.

New delivery manifests retain the candidate and delivery physical roots. Both standalone collectors compare the claimed source payload with the manifest and retain `source_files`; they reject installation under a captured candidate/delivery root. This preserves the separation check after project moves. Older delivery/inspection records need new packaging and inspection for fresh validation, never edits to sealed evidence. Keep machine-local paths in bounded evidence and review/redact them before sharing.


## Version 0.24.1 task, state and signing contracts

For a managed task, pass `--task-id TASK_ID` to `tools/unreal/run.mjs` (compile, automation or package) before execution. The signing sealer also accepts `--task-id`; use its returned signing receipt ID for a signing task. The task must be actionable in the current stage, have completed dependencies and matching verification. The pre-run plan captures the objective, stop condition, allowed paths, dependencies, verification and declared input identities. The recorder retains a failed task-stability check if those change during execution. `finish-task` rechecks that definition and original fixture bytes. Owner, priority and administrative notes may change without invalidating the proof. Old unbound task observations remain history; collect fresh task-bound evidence for a new completion.

The 2 MiB state and 8 MiB journal-event bounds apply to the exact serialized bytes, before either file is changed. A supported history head can replace an oversized/damaged cache through approved recovery. This does not provide automatic archival of a genuinely oversized historical head. After completion, governing plan edits require an explicit approved reopen; an unchanged plan is still a harmless retry.

A caught fresh-record write/sync error removes only the incomplete file still
owned by that write, so it cannot leave an unfinished journal event blocking a
later retry. Existing files and unrelated replacements are preserved. A failed
first journal write also removes its empty new history directory; nonempty
history is retained. Once an event is successfully written and synced, a later
state-cache replacement failure keeps that committed event for approved
exact-head recovery. Abrupt process/power loss and damaged history still need
inspection; this is not automatic truncation or storage-durability certification.

Signing preparation and the derivative retain the approved launch entry point. Delivery manifests and both clean-PC collectors require that same entry point when signing is selected; an approved direct runtime is supported, but a different unsigned launcher cannot stand in for it. Sealing compares the complete original and signed payload after all signature checks and uses that verified inventory for the derivative. A concurrent change is retained as a failed attempt. Existing signed-copy records without the entry-point binding need fresh preparation/sealing and installation proof; preserve their original history.

Calendar overflow is rejected in actual observation/review timestamps and future defect exceptions. These checks establish internal consistency, not authenticity of a human observation or a real certificate.


## Version 0.24.2 freshness and completed-release checks

Observation plans retain their actual creation revision. Approved evidence retirement starts a revalidation boundary; re-filing an old report, changing its filing date, or reusing a pre-retirement plan cannot clear that duty. An in-flight run crossing retirement keeps a failed recovery-stability result and needs a newly planned matching retry. New recovery plans are required after a recorded retirement; old receipts and plans remain immutable history.

Task-bound proof rechecks concrete task input identities when a milestone or defect recheck consumes it, including after task completion. Keep completed tasks unchanged; use a bounded follow-up task for new proof when its inputs change. An identical input restoration is still equivalent, and harmless administrative metadata remains outside the task stamp.

At complete, replacing the candidate, delivery or signing policy requires an explicitly approved reopen. Exact candidate/delivery/policy retries preserve approval. Approved evidence retirement from complete reopens concept because it invalidates every milestone approval; history still retains the earlier release. The next command detects missing completion prerequisites and changed retained payloads rather than reporting wait. Supply the actual engine root for full fresh completion checks.

Portable collectors accept equivalent short/expanded Windows report paths but reject linked report parents, alternate streams and existing outputs. Write reports outside the candidate, delivery payload and installed player; otherwise collecting an inventory would change the very payload being verified. The single-file PowerShell collector retains its Windows PowerShell 5.1 compatibility.
