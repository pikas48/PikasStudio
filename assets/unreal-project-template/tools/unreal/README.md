# Unreal workflow tools

This is Unreal's independent progress, evidence, build/test and release toolset.
It requires Node.js 20+ on the development PC and built-in modules. Delivery ZIP
creation/inspection uses PowerShell 7.2+ there. The standalone clean-PC collector
uses built-in Windows PowerShell 5.1; it needs no Node, Unreal or SDK installation.

Start with [the operating guide](../../docs/unreal-governance.md).
Codex maintains the technical files and explains one next step to the beginner.

- `studio.mjs`: explicit initialization/adoption, status/next, plan and task
  changes, preplanned observations, failures/rechecks, defects, approvals,
  reopen, handover/publication records and approved recovery.
- `run.mjs`: managed native UBT compile, Editor Automation and UAT package
  operations. Configure actual tools from the example and installed help;
  unchanged examples are refused. Actual engine execution is required.
- `project-facts.mjs`: read-only descriptor inspection, source snapshots,
  comparison and actual package inventories. Basic mode is useful early; final
  review needs enabled and reviewed engine/plugin/external/toolchain admissions.
- `delivery.mjs`: create/select exact ZIP or directory delivery; inspect
  separate installed bytes against its retained manifest.
- `player-inventory.ps1`: portable clean-Windows file inspection. Pass
  `-Manifest -Artifact -Install -Source -EntryPoint -EnvironmentId -UserData -Out`.
  `player-inventory.mjs` is the optional Node alternative. Neither installs,
  launches a game or proves a human played.
- `signing.mjs`: configure an approved policy, prepare an authorized separate
  copy, and seal it after separately authorized signing. Windows signature
  trust and unchanged PE images are verified; this tool never signs.

Run from the actual game root or pass `--project PATH`. Use `studio.mjs help`
for commands and the operating guide for approval/recovery semantics.
Examples are templates, not observed project facts or passing evidence.

Source identities include actual file bytes and portable labels; local
configuration must be reviewed again on each PC. Full coverage conservatively
includes admitted engine resources, effective Game plugins, plugin registry,
external roots and selected native tools/SDK inputs. Review actual build/cook
rules for custom libraries, global configuration, environment and Editor-only
cook dependencies; automatic universal dependency discovery is not provided.
Linked inputs/outputs are rejected. No inspection modifies admitted sources.

Actual target receipts must show Win64/x64 Game Shipping for final candidates;
actual runtime bytes must match the package. Named Automation results must be
complete, consistent and passing. All skipped results currently fail validation;
select a supported suite without irrelevant skipped cases. Runtime/human checks
remain distinct. A report is an accountable record, not independent proof that
the observer's claims happened.

Operational state/history is created only through explicit initialize/adopt in a
chosen game project. Opening this template or installing files starts no engine
and publishes nothing. Real-engine rehearsal remains deferred; see
[rehearsal.md](../../docs/rehearsal.md).
