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

Runs retain their real command, stdout/stderr, pre-run source/requirements,
actual target receipts or Automation JSON, post-run comparison and passed/failed
outcome. Empty, missing, malformed, skipped-required, failed or incomplete test
results cannot pass. Actual Win64/x64 Game Shipping metadata and matched staged
runtime bytes are required for final builds. Blueprint staging may rename an
engine executable; its actual bytes still must match. The actual player root is
selected inside any Windows archive wrapper, with an explicit verified
`package_subfolder` when ambiguous. No compile or package result proves play.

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
