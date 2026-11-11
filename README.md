# PikasStudio

PikasStudio is a reusable Codex workflow for taking a Unity or Unreal Engine game from an initial idea to a supported Windows release. It packages thirteen discoverable skills. Each engine has its own installable workflow, progress tracking, build/test tools, evidence and milestone checks. Codex guides the order and handles routine coding choices for a beginner.

Unreal Engine is the primary development and real-project testing focus. Existing Unity support is retained as a secondary route.

Version 0.24.26. Unity and Unreal are separate engine choices; neither installed workflow needs the other. This is a template, not a prebuilt game. Unreal now includes its own governed idea-to-shipment path and native process adapters. The real Unreal 5.8.4 rehearsal now has native FunctionalTests, a verified local Shipping build and owner play feedback; clean-Windows and final release checks remain pending. Isolated fixtures alone do not prove gameplay. See [UNREAL-PARITY.md](UNREAL-PARITY.md) for capabilities and remaining limits. Publication always needs separate authorization.

The current real-project repair is tracked in [FIXES-0.24.26.md](FIXES-0.24.26.md). The offline review reached its [actual-project testing handoff](REVIEW-READINESS-0.24.24.md). Review history is in [AUTONOMOUS-REVIEW-LOG.md](AUTONOMOUS-REVIEW-LOG.md), and current direction is in [HARDENING-STATUS.md](HARDENING-STATUS.md). The earlier autonomous review Goal was cleared; actual Unreal project rehearsal is underway.

## Download and work from multiple PCs

This is the template repository, not a game project. Cloning or opening it does not install the workflow into a game. Keep your actual game projects separate and use the appropriate installer when you choose to add the starter.

1. Sign in to your GitHub account in GitHub Desktop on each PC.
2. Choose **File → Clone repository → URL** and use `https://github.com/pikas48/PikasStudio`. The repository is private, so you must be signed in to an account with access.
3. Before editing on a PC, click **Fetch origin**, then **Pull origin** if offered, to get the latest changes.
4. Open that local PikasStudio folder in Codex or your editor. Change reusable files here: `skills/`, `scripts/`, or the appropriate engine template under `assets/`.
5. In GitHub Desktop, review the changes, write a short summary, choose **Commit to main**, then **Push origin**. Fetch/pull on the other PC before continuing there.

Avoid editing the same files on two PCs before syncing. If GitHub Desktop reports a conflict, review it rather than discarding either PC's work. A ZIP download gives you a snapshot, but use a clone for two-way updates.

Changes made inside an installed game project do not automatically update this template. Bring reusable improvements back here deliberately; keep game-specific code, saves, accounts and project state out of this repository. Unity updates support `-Mode Update -DryRun`; the Unreal starter preserves local edits and previews with `-DryRun`. Both installers resolve the selected project directory before planning and use that resolved root throughout installation. They recheck the preview before writing and stop if a source, destination or manifest changed; rerun against the current files to preserve edits. Installation history is staged in a new file and replaced only after writing finishes and its original identity is rechecked. A caught staging failure leaves the previous history intact for retry. Keep one installer writer at a time.

## Skills

The thirteen skills route to the selected engine's own instructions. Unreal 0.24 adds structured progress and recoverable history, a dependency-aware queue, observed checks and bug rechecks, UBT/UAT/Automation runners, optional signed-copy verification, delivery/installation checks and separately authorized customer-path completion. Codex maintains the records and explains real decisions; see [REPAIR-NOTES.md](REPAIR-NOTES.md).

- `$game-studio` — onboarding, state, stage gates, routing, and project adoption
- `$game-vision` — concept, audience, scope, commercial model, and market fit
- `$game-design` — systems, mechanics, balance, content, and design governance
- `$game-foundation` — engine setup, architecture, CI, save versioning, and security
- `$game-prototype` — risk prototypes and the production-quality vertical slice
- `$game-production` — epics, stories, estimates, milestones, risks, and retrospectives
- `$game-develop` — story implementation and specialist feature teams
- `$game-assets` — art, audio, VFX, provenance, licensing, and import budgets
- `$game-experience` — UX, UI, controls, accessibility, and localization
- `$game-quality` — test strategy, defects, playtests, hardware, and compliance
- `$game-optimize` — performance baselines, visual diagnosis, memory, and polish
- `$game-release` — candidates, signing, stores, launch, rollback, and patches
- `$game-live` — launch monitoring, incidents, telemetry, support, and updates

## Fresh Unity project: Windows quick start

Check prerequisites in a normal PowerShell terminal before using either engine's
starter: `pwsh --version` must report PowerShell 7.2+ and `node --version` must
report Node.js 20+. Prefer a maintained Node.js LTS release from
[nodejs.org](https://nodejs.org/en/download). A runtime available inside Codex
does not necessarily make these commands available in other terminals. After
installing tools or changing PATH, reopen the terminal and check again.

1. Create the project in Unity Hub and close the Editor after the first import.
2. Use PowerShell 7.2+ and Node.js 20+ on the target PC. Run the installer from PowerShell (first add `-DryRun` to preview):

   ```powershell
   & "C:\path\to\PikasStudio\scripts\install-unity-project.ps1" `
     -ProjectPath "C:\path\to\MyUnityGame" `
     -InstallSkills
   ```

3. Open the Unity project root in Codex.
4. Review the project hooks with `/hooks`. Trust them only after inspecting `.codex/hooks.json` and the scripts under `.codex/hooks/`.
5. Start a new Codex task with:

   ```text
   Use $game-studio to start this Unity game from zero: [your idea].
   Run $game-foundation setup-engine first, checking this project's Unity CLI,
   Pipeline and MCP against their current canonical releases. Suggest missing
   tools or compatible upgrades; do not install them without my approval.
   ```

The workflow will lead the order of work and make ordinary coding choices for you. It will pause only for game decisions, scope, spending, accounts, or publication. It checks the actual project PC for the current Unity CLI and Coplay Unity MCP release; missing tools are recommendations, not automatic installs.

The installer has explicit Initialize and Update modes. Run `-Mode Initialize -DryRun` first for a new project. For an existing installation run `-Mode Update -DryRun`; populated production/design/state files are preserved, conflicts are copied for review, and no update deletes project files. Legacy installations without usable baseline hashes preserve changed files as conflicts. Normal and supporting destinations, including backups, conflicts, the manifest and hook outputs, reject linked paths instead of following them outside the project.

## What is installed

The following list describes the Unity project starter and its automated governance tooling.

The project receives:

- `AGENTS.md` with Unity-safe working agreements
- a project `.gitignore` for generated Unity files and local secrets; existing
  customized files are preserved for conflict review
- nested `AGENTS.md` files for Unity code, tests, packages, project settings, production records, and documentation
- `.codex/agents/` with focused studio roles
- `.codex/config.toml` and a session-context hook
- `.agents/skills/` when `-InstallSkills` is selected
- `production/studio-state.json` v3, conditional stage gates, profiles, immutable typed evidence receipts, reopen history, and production templates
- design, architecture, QA, release, live-operations, evidence, build, and decision templates
- path-specific `docs/standards/` guidance for Unity code, serialized assets, tests, packages, and production records
- Unity CLI fallback scripts under `tools/unity/` for validation, tests, builds, source snapshots, and evidence receipts
- additional Unity specialists for rendering, UI, Addressables, builds, tests, input, audio, localization, and optional multiplayer
- profile, package-decision, traceability, asset-ledger, performance, save-contract, and player-journey records

## Unity first-session sequence

```text
$game-studio start
$game-foundation setup-engine
$game-vision brainstorm
$game-vision concept-greenlight
$game-design map-systems
$game-foundation bootstrap-project
$game-prototype prototype-plan
```

Do not advance a gate because a document exists. Gates require evidence recorded in `production/studio-state.json`, and the user approves every stage transition.

Unity CLI and MCP are optional. After opening a project, run `$game-foundation unity-cli-check` for a read-only CLI/Editor preflight and `$game-foundation unity-mcp-check` if Coplay Unity MCP is configured. Use the live path that supports the task; fall back to the included scripts when neither is available. Git history and pushes remain under Git Desktop.

For governed project setup, use `node tools/studio/studio.mjs configure-profile --file production/profiles/your-profile.json --project-name "Your Game" --engine-version YOUR_ACTUAL_VERSION --confirm-user-approval`. Use `next`, `trace-check`, `asset-check`, `content-check`, `defect-check`, `foundation-check`, and `ready-check` through that entry point. Git tracking and commits remain your responsibility.

Codex maintains the task queue, named-test coverage map, bug list and package records for you. Unresolved failures block readiness until verified again. Package verification checks the actual archive or delivery folder against the approved candidate, plus a captured inventory of the separately installed files. See `docs/evidence-format.md` and `docs/studio-operations.md` in the installed project. Existing schema-3 history is retained; old package/coverage records may need fresh verification before new approvals.

The approved slice also saves the game's finish line: required features, content and player checks. Changing or removing those needs your approval and affected checks must be repeated. Release requires a human playthrough of the actual final candidate; published completion needs a verified customer download for every selected channel. Codex maintains these records and explains the decisions—you do not need to fill technical forms yourself.

Final shipping and launch steps recheck the earlier release requirements, even after approval. Choosing Steam, Epic or Microsoft Store later uses a separately approved channel change, preserving the game and earlier milestones. Reopening an earlier design stage archives the old finish line; reapproving an unchanged one does nothing. Damaged requirements records have a backed-up recovery path.

Fresh checks retain the actual pre-run snapshot, timing and covered content-file hashes; changing a content mapping calls for new checks, not another approval for the same scope. Read-only Unity package discovery handles built-in and external local packages with portable metadata copies, without changing packages or treating runtime packages as non-shipping.

Early failed checks also stop approval. A fully observed prototype that disproves its hypothesis can be explicitly pivoted or discarded without rewriting the failure as a pass. External local package contents contribute to build freshness; unchanged rediscovery preserves ownership records. Actual build dependencies and runtime Resources in test folders receive ownership checks. Combined damaged requirements/evidence recovery has one approved, backed-up path, and fresh reviews reject impossible dates. Codex handles these records and explains the user-facing decisions.

The first setup records actual engine/integration results in `production/engine-setup.json`, completes `production/build-targets.json`, sets budgets, and aligns the save contract with the chosen profile. Unknown latest versions are reported as unknown, not silently considered current. Live CLI/MCP is optional; batch is valid when the Editor is closed.

## Existing Unity project

Run the installer with `-Mode Update -DryRun`. Then invoke `$game-studio` with the `adopt` operation. Adoption inventories the project, reverse-documents the current state, identifies missing evidence, and leaves existing gameplay and assets untouched unless the user authorizes changes.

## Unreal Engine project: Windows quick start

The Unreal layer includes its own `tools/unreal/` progress, evidence, build/test and release tools, Markdown design/context records and twenty-one optional specialist roles. Confirm the actual selected engine and current compatibility; descriptor association is not an installed-version observation. Setup guides cover native MCP and Nwiro. Neither integration is mandatory. The installer does not install engines, plugins or hooks, run a game, initialize operational state, or publish anything.

Its project `.gitignore` excludes root generated caches/builds and PC-specific
tool configuration, while retaining authored `Build/` resources and prebuilt
plugin binaries. Existing customized ignore files are preserved for review.

With only an idea, open this template in Codex, say you want an Unreal game and
describe the player experience. `$game-studio` can establish the smallest loop
and `$game-foundation` can guide project creation. Install the project layer
only after that separate Unreal project exists; opening this repository alone
does not install anything into a game.

If those skills are not installed in Codex yet, use this prompt from the template
folder instead: “Read `skills/game-studio/SKILL.md` and its Unreal route. Help me
start an Unreal game from this idea: [idea]. Guide the project creation first;
keep the template separate from the game.”

1. Create or open your Unreal project with its intended Editor version and finish the first Editor open.
2. Preview the PikasStudio starter installation from PowerShell 7.2+:

   ```powershell
   & "C:\path\to\PikasStudio\scripts\install-unreal-project.ps1" `
     -ProjectPath "C:\path\to\MyUnrealGame" -InstallSkills -DryRun
   ```

3. If the preview is right, run without `-DryRun`. `-InstallSkills` places the thirteen skills in `.agents/skills/`; omit it only when an installed PikasStudio plugin already supplies them. User edits are preserved in the project; incoming changed templates are copied to a conflict folder.
4. Open the game project root in Codex with Node.js 20+ available. Read `docs/unreal-governance.md` and use this prompt:

   ```text
   Use $game-studio to start this Unreal game from this idea: [idea].
   Guide me through the work in the right order and make routine coding choices.
   Use Unreal's own tools/unreal workflow. Run $game-foundation setup-engine,
   checking the actual project and latest compatible engine/tools/MCP information.
   Suggest missing tools; ask before installing or upgrading them.
   Keep explanations simple. Prepare the real plan and initialize or adopt
   explicitly; do not treat sample files or old notes as verified game evidence.
   ```

After explicit initialization, `production/unreal-studio-state.json` and its hash-checked history govern Unreal progress. Markdown keeps the readable design, setup, decisions and context. Codex runs `tools/unreal/studio.mjs status` and `next`, maintains the plan/queue and collects actual checks. UBT/UAT/Automation runs preserve real commands, raw results and source identities. Unreal never uses Unity's `tools/studio` or `tools/unity` scripts.

The installed `.codex/README.md` explains optional role use, inherited permissions
and the main-agent fallback. Role files do not authorize automatic delegation.
Existing Codex/MCP settings are preserved as user changes or conflicts during
installation and update; review incoming configuration instead of overwriting it.

Final Unreal reviews require actual Win64 Game Shipping output, declared engine/plugin/toolchain input coverage, real player/hardware/human checks and verified clean-Windows prerequisites. ZIP/directory delivery and separate installed files must match the selected candidate. The clean-PC inventory collector uses built-in Windows PowerShell, without installing Unreal/Node/SDKs there. Optional signing verifies a separate copy; it never signs automatically. Shipment-ready can end with a handover. Publication and every selected channel's customer download are separate steps.

If you install Nwiro Integration Kit separately, follow `docs/nwiro-mcp.md` to connect its Editor tools to Codex. The PikasStudio installer only copies setup guidance; it never installs or configures the third-party plugin.

## Template validation

The template tests use isolated projects and simulated tools, including both installers, session context and each engine's independent progress/evidence implementation. The command below validates Unity's seeded state; Unreal operational state is created only in an actual chosen project through its explicit initialization.

From the plugin directory:

```powershell
node scripts/validate-studio-state.mjs assets/unity-project-template/production/studio-state.json
node --test scripts/test-studio.mjs scripts/test-template.mjs scripts/test-unreal-facts.mjs scripts/test-unreal-studio.mjs
```

The regression suites use isolated mock projects/tools, not this PC's engine installations or a live Nwiro connection. Real-project testing is deferred until the user decides to begin it; each engine starter has a `docs/rehearsal.md` for that future work. `docs/evidence-format.md` defines Unity receipts only. For v1/v2 Unity projects, update with conflict review, then explicitly migrate; the original state is backed up and legacy gates are not automatically certified.

Local review and repair records: [detailed broad review](BROAD-REVIEW.md) and [completed repair batch](BROAD-FIXES.md). These document local uncommitted work; they do not certify real-engine or game delivery results.


## Maintaining a release

Version 0.24.2 also rechecks task inputs at milestone consumption, requires genuinely new post-recovery observation plans, protects completed-release changes, includes hidden player files and aligns Windows output/ownership and session-summary guards. After changing the version or adding/removing template/skill files, run `node scripts/update-template-inventory.mjs`, then `node scripts/update-template-inventory.mjs --check` before distributing the bundle. Both installers require the exact selected-engine/skills file set to match this versioned inventory before project writes or dry-run execution; unexpected files require an explicit inventory refresh. Copy planning uses that validated source set, so newly appearing unlisted files cannot enter the operation through a later rescan. It is a completeness check, not an authenticity signature.
