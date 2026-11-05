# PikasStudio: fixes and detailed review

Review date: 2 November 2026. Baseline: version 0.24.0, commit `1f93be6`.
This report covers that baseline plus the local changes described below.
The changes have not been committed, pushed, published or installed into a real game.

## Assessment

The clone is complete. Both engine templates, all thirteen skills, the plugin
manifest, installers, documentation and test suites are present. No missing
tracked files, unresolved local JavaScript imports or broken relative Markdown
links were found. There are twenty Unity roles and twenty-one Unreal roles.

The workflow has substantial simulated coverage of evidence freshness, failures,
recovery, scope changes and release authorization. The review found concrete
Windows compatibility and command-validation problems, plus missing Unity
installer guards. Those have been fixed locally. Engine integration remains
unproven until the documented disposable-project rehearsals are performed.

This is an engineering review of the reusable template, not certification that
a game compiles, plays well, meets store requirements or is ready to ship.

## Fixes completed

| Finding | Previous behavior | Local change and verification |
| --- | --- | --- |
| Windows shortened folder names | `Resolve-Path` could retain `JOHNDO~1` while `GetFullPath` expanded it, making both installers reject valid destinations. Unity CLI connection checks also compared inconsistent representations. | Normalize roots consistently in both installers and Unity's shared project/CLI helpers. The affected 26 checks passed with the original shortened TEMP path, without changing TEMP. |
| Signing file identity | Unreal's retained proof check compared path text. Short and full names for the same file could disagree. Unity had a similar assumption when checking an actual verifier's path. | Both signing implementations compare current physical file locations, retain hash checks, and reject missing or different files. Unity's mock signature helper now returns physical paths to exercise this boundary. A new Unreal regression rejects a different physical file even when its bytes match. |
| Unity installer source/project overlap | A valid Unity project nested in the template repository could be admitted as an installation target. | Check physical source/destination boundaries before writes, matching the existing Unreal protection. A new regression reproduced the acceptance before the fix and now rejects it without changing the destination. |
| Unity linked template sources | Unity lacked Unreal's source-link preflight. | Reject linked source folders or entries before copying. A regression verifies refusal, unchanged destination files and preserved external reference content. |
| Ambiguous Unity/Unreal identity | Unity installation accepted a folder with both Unity markers and an Unreal descriptor. | Reject the ambiguity before writes. A regression verifies the destination is unchanged. |
| Unity Editor lock ownership | Substring matching could miss an active Editor using a shortened path, or confuse a nested, different project with this one. | Parse the Editor's project argument and compare physical directories. Simulated process cases cover shortened paths, a junction alias, a different project, an unknown project and failed process inspection. Keep the lock and refuse batch work when ownership cannot be checked. |
| Unity command options | Misspellings and duplicate options were silently accepted. Bare confirmation flags could receive truthy text such as `false`. | Add command-specific option validation to the studio, signing and delivery entry points. Reject unknown/duplicate options, missing values and text after boolean flags before project writes. Signing preparation requires a real boolean confirmation. Preserve positional Editor-lock commands and handle their named action consistently. |
| Project ignore defaults | Neither starter distributed an engine-specific `.gitignore`. | Add generated-folder and local-secret defaults. Unreal keeps authored `Build/` resources and prebuilt plugin binaries. Fourteen representative ignore/keep checks passed. Existing customized files follow the installers' preservation/conflict rules. |
| Normal-terminal Node availability | Node worked through Codex's bundled runtime but was absent from the user's ordinary Windows PATH. | Install official Node.js 24.22.2 under the Windows user's local Programs folder, verify the downloaded ZIP against the official SHA-256 list, and add its directory to the user PATH. A fresh Windows PowerShell process found Node and npm. Previous PATH and installation details are retained in ignored local audit output. |

The README now explains how to check prerequisites outside Codex and describes
the ignore-file behavior. Reopen terminals or applications that inherited PATH
before the Node installation if they still cannot find it.

## Verification

Final regression summary: **250/250 passed, zero failed, zero skipped, zero
cancelled and zero unfinished tests**, against the finished code. This includes
154 Unity cases, 30 installer/session-template cases, 12 Unreal fact cases and
54 Unreal workflow cases. The historical `defect-check --strict` spelling remains
supported without relaxing defect checks. The runtime/configuration file hashes
were checked for changes during final verification; none changed.

The final raw summary is retained locally at
`.cache/review-2026-11-02/test-summary.json`, with four `verified-*.log` files.
Earlier failed reproductions and intermediate runs remain separate audit files;
they were not relabelled as passing results.

The 154-case Unity suite is partitioned into three non-overlapping sets of exact test
names to reduce elapsed time. All names are assigned exactly once. The other
three suites run in full. Each suite uses unique disposable fixtures; TEMP is
left in its original shortened Windows form. Passing fixtures are not recorded
as real game evidence.

The normal Windows user's prerequisites were also checked: Node.js 24.22.2 and
npm 11.19.1 run from a fresh Windows PowerShell process, and the installed
Microsoft PowerShell package reports version 7.6.9.0. Codex's bundled runtimes
are separate from these user-installed tools.

The installed PowerShell 7.6.9 and Node.js 24.22.2 also passed a separate
31-check installer/path/command regression run with the ordinary Windows PATH,
so the local setup was exercised outside Codex's injected tool paths.

Static checks passed for:

- 28 JSON/assembly-definition files, 43 TOML files and 13 YAML files.
- All 13 skill definitions using the available skill validator.
- All 41 JavaScript modules and 23 PowerShell scripts.
- Required fields and unique names in all 41 specialist role files.
- 121 relative JavaScript imports and all 62 current relative Markdown links
  (the 61 original links plus the new review link).
- Unity's untouched initial state, which is valid but correctly fails concept approval.
- Version agreement between the README and plugin manifest, and Git whitespace checks.

A limited scan found no private-key blocks or common GitHub/OpenAI token
patterns in repository files. That scan is not a guarantee that every possible
secret format or private data item is absent. Local installation receipts,
downloaded runtimes, validation libraries and raw test logs are kept under the
ignored `.cache/review-2026-11-02/` directory, not in the distributable templates.

To reproduce the normal regression check from this repository:

```powershell
node scripts/validate-studio-state.mjs assets/unity-project-template/production/studio-state.json
node --test scripts/test-studio.mjs scripts/test-template.mjs scripts/test-unreal-facts.mjs scripts/test-unreal-studio.mjs
```

## Review by area

| Area | What was reviewed | Result and practical boundary |
| --- | --- | --- |
| Repository and dependencies | Tracked files, plugin metadata, internal imports, skill/reference paths, Node/PowerShell requirements and version consistency. | Complete. Runtime JavaScript uses Node built-ins; a missing root `package.json` or `node_modules` is not a broken installation. Engines and their selected native tools remain separate project prerequisites. |
| Installation and updates | Dry runs, source/destination boundaries, links, path collisions, manifests, existing configuration, backups, conflict copies and installed skill hashes. | Existing tests and new guards cover these cases in disposable projects. Updates preserve customization through their documented rules. They do not merge arbitrary user changes automatically. |
| Codex integration | Compatibility manifest, skill folders, hook commands and paths, standalone role fields, optional delegation and inherited permissions. | Matches the relevant official documentation reviewed below. A skills-only plugin does not need an empty MCP server configuration. Reading the clone does not install it into a game or trust its hooks. Actual plugin discovery/trust was not exercised in a new desktop session. |
| Unity architecture and builds | Runtime/Editor/test assembly boundaries, C# build helper, loaded-package discovery, ordered scenes, backend/target checks, source snapshots, NUnit parsing and failure retention. | Fixtures cover these contracts, including a C# compile against API-shaped stubs. A real Unity import, Test Framework run, Mono/IL2CPP build or player launch was not performed. Empty test assemblies correctly do not count as passing tests. |
| Unreal architecture and builds | Independent records/tools, target receipt parsing, native argument arrays, Automation reports, UBT/UAT packaging, Win64 PE checks, runtime-byte matching and full input resolution. | Independent of Unity. Fixture coverage includes failures, timeout/cancellation, archive wrappers and renamed runtime executables. Installed engine behavior, custom targets and actual SDK selection still need rehearsal. |
| Evidence and state integrity | Hashed artifacts, source/requirements/candidate bindings, pre-run plans, revisions, write leases, retained failures, retry relationships, corruption and approved recovery. | Strong coverage of stale, missing, changed and failed evidence. Hashes are integrity checks; they do not authenticate human consent or prove a person played the game. A user with write access can edit the local records and tools. |
| Production and design governance | Stage order, scope baselines, task dependencies, acceptance, selected/deferred work, bug definitions, major-bug exceptions and completed-work behavior. | Fixtures exercise scope and candidate changes, revalidation and preservation of history. Routine coding choices remain distinct from product decisions. Human judgment is still needed for appropriate scope, enjoyable play and valid risk acceptance. |
| Assets and dependency ownership | Source coverage, build/plugin dependency facts, active Unity package metadata, external/local package freshness, license proofs and Unreal plugin/toolchain admissions. | Useful checks for completeness and freshness. Declared admissions and file hashes do not automatically discover every custom build/cook dependency or establish legal rights. |
| Shipping and signing | Original-preserving signed copies, file/image binding, ZIP safety, delivery manifests, independent installations, prerequisite observations and current candidate/channel authorization. | File-layout and failure cases have mock coverage. Real certificate trust, prerequisite delivery on clean Windows and customer downloads remain untested. The tools do not purchase certificates, sign or publish automatically. |
| Live support | Conditional live-service paths, publication binding, post-launch observation periods and handover. | Offline games avoid invented live-service obligations. Real services and customer data were not touched. Multiple old releases' continuing obligations still require deliberate tracking as documented. |
| Documentation and usability | Quick starts, engine routing, preservation rules, beginner guidance, evidence honesty and deferred-rehearsal instructions. | Core routes and links are present. The documentation is extensive; a short beginner checklist would improve navigation but is not a missing runtime component. |

## Remaining findings and limits

### 1. High priority: real engine rehearsal is still outstanding

This is the largest remaining readiness gap. Both engine-specific rehearsal
documents explicitly defer live testing until the user chooses it. This review
used isolated mocks and did not initialize a real game, launch an Editor,
install an engine/plugin, use live MCP, sign commercial output or publish.

The next engine-validation step is a disposable project using the intended
Editor version and actual toolchain. For Unity, verify import, both test modes,
the real C# build helper and a packaged start-to-exit loop. For Unreal, exercise
the selected Blueprint and/or native path, real Automation output and a Game
Win64 Shipping package. Then verify independent installation, clean-Windows
runtime prerequisites and actual human play. A store-connected rehearsal is a
separate step with its own accounts, costs and publication decisions.

References: the Unity and Unreal starters each contain `docs/rehearsal.md`.
Their existence is a procedure, not a recorded passing result.

### 2. Medium priority: template validation is manual

There is no repository `.github/workflows/` automation for these regressions.
The documented local command works, but future pushes can bypass it. A Windows
CI job running syntax/state validation and the four suites would make future
regressions easier to catch. No workflow has been enabled or remotely run by
this review; its runner and private-repository usage should be chosen
deliberately. This does not prevent local use of the template.

### 3. Documented engineering limits remain

- Full Unreal engine/SDK/plugin hashing can be expensive. Actual build/cook
  dependency review is still required for custom inputs.
- Unreal structured state has a 2 MB bound. Very large histories may need a
  tested archival/schema extension; deleting history is not a valid workaround.
- ZIP/directory delivery assumes exact payload bytes. Store DRM, installers or
  MSIX transformations need an explicit reviewed adapter and verification model.
- Optional live integrations are project/version dependent. No installed-version
  or compatibility conclusion was inferred from a descriptor or a reference guide.
- Local hook warnings and role instructions are behavioral guidance, not an
  independent security boundary. Hooks require actual trust, and roles inherit
  the session's permissions.

These are limits of the current design, not evidence of missing cloned files.

## Official documentation checked

- [OpenAI plugin packaging](https://developers.openai.com/plugins/build/plugins):
  the existing `.codex-plugin/plugin.json` layout remains a supported compatibility
  format; skills and hooks are optional capabilities rather than mandatory MCP wiring.
- [OpenAI hooks](https://learn.chatgpt.com/docs/hooks):
  hook files, Windows command overrides, plugin-root variables and hook trust.
- [OpenAI custom agents](https://learn.chatgpt.com/docs/agent-configuration/subagents):
  standalone role files, required fields, concurrency settings and inherited permissions.
- [Epic command-line Automation](https://dev.epicgames.com/documentation/unreal-engine/run-automation-tests-in-unreal-engine):
  the runner's test-command/report-export pattern is documented. This does not
  establish behavior in an installed project.
- [Epic target receipts](https://dev.epicgames.com/documentation/en-us/unreal-engine/API/Developer/DesktopPlatform/FTargetReceipt):
  target/build-product and effective-plugin fields used by the adapters.
- [Unity CLI release notes](https://docs.unity.com/en-us/unity-cli/release-notes):
  read-only status/version/update-preview guidance remains subject to the actual
  installed CLI's supported options.
- [Node.js downloads](https://nodejs.org/en/download) and the
  [official release checksums](https://nodejs.org/dist/v24.22.2/SHASUMS256.txt):
  source and integrity check for the user-level Node installation.

## Local handover

Changes are local and reviewable in GitHub Desktop. No Git commits, branches or
pushes were created. The template's release version remains 0.24.0; this report
describes local fixes rather than a published new release. No synced ChatGPT
project reference files were edited.
