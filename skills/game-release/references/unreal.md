# Unreal Engine release and launch

Read the installed `docs/unreal-governance.md` first. After explicit initialize/adopt, Unreal's `production/unreal-studio-state.json` and hash-checked history govern progress. Use `node tools/unreal/studio.mjs status` and `next`; Markdown is readable context. Damaged structured state requires recovery, never a Markdown fallback or reset. Use only Unreal's own `tools/unreal/` tools.

Read `production/release-readiness.md`, `build-targets.md`, `defects.md`, `evidence-log.md`, and the approved scope/state. Follow `docs/studio-operations.md`; Unity delivery/signing helpers and automatic gate commands do not apply.

For final delivery, apply the installed `docs/unreal-engine.md` Windows release checks. Require the actual Win64 Game target in Shipping configuration; Development/Debug/Test/Editor outputs do not satisfy final package approval. Keep automated Editor/Development results labelled with their actual target/configuration/source, and verify the relevant packaged-player behaviour on the final Shipping candidate. Record each channel's runtime prerequisite delivery method and observed install/first launch on an approved clean Windows baseline in `production/release-readiness.md`. A bundled installer or a successful development-PC launch alone is insufficient. Missing or failed checks block release readiness.

- `release-checklist`, `team-release`: identify the exact Unreal version, source/content/configuration, cooked maps, plugins, Win64 candidate, package files/hashes, regression/performance/hardware/language checks, licenses/credits, save compatibility, and known issues.
- `package-sign`: use the project's actual Unreal packaging/UAT path and a fresh output. If Windows signing is selected and authorized, sign a separate copy with the approved real tool/certificate, retain original bytes/identity, verify signatures and installed files, and repeat affected candidate checks.
- `store-readiness`, `launch-checklist`: inspect current requirements for the selected Windows delivery channels. Store selection alone authorizes no accounts, fees, uploads, or publication.
- `changelog`, `patch-notes`, `day-one-patch`: describe verified player-visible changes and compatibility from the actual candidate.
- `rollback-plan`, `hotfix`: identify the known-good release and save/data compatibility, bound and verify the change, package it, and rehearse applicable recovery.

Before handover, verify a separate clean installation, actual installed-file inventory, complete player journey, and human feedback on that same final candidate. Run Unreal's current `gate-check` / `ready-check`, then record actual user approval through `approve`. Shipment-ready is a valid stopping point. Publication needs separate explicit authorization; afterward verify the customer download for every selected channel. Candidate/channel changes renew affected checks and approval. Never use old candidate evidence to approve new bytes.
