---
name: game-release
description: Prepare signed release candidates, store and platform metadata, compliance evidence, changelogs, patches, rollback plans, and launch execution for a complete game. Use at beta, release-candidate, launch, or hotfix stages.
---

# Game Release and Launch

Make a release reproducible, supportable, and reversible.

## Engine route

If there is only an idea and no engine project yet, use the user's explicitly chosen engine, or explain a recommended engine and ask for the choice. Use that engine's vision/design route to establish the smallest loop, then guide project creation through its foundation route. Do not default to Unity, invent installed versions, or require the beginner to choose unfamiliar architecture. Installing an engine, SDK or paid integration still needs approval.

Identify the engine from the actual project descriptor (`.uproject` for Unreal, or Unity's project folders/version file). For **Unreal Engine**, read [references/unreal.md](references/unreal.md), complete the selected operation there, and skip the Unity workflow and its operation references below. For **Unity**, continue below. Resolve an ambiguous project identity before engine changes.

## Unity workflow

1. Select `release-checklist`, `launch-checklist`, `package-sign`, `store-readiness`, `changelog`, `patch-notes`, `rollback-plan`, `hotfix`, `day-one-patch`, or `team-release`.
2. Read [references/operations.md](references/operations.md).
3. Verify source fingerprint, Unity version, packages, build settings, content lock, platform, signing, artifacts, save migration, legal/licensing, accessibility, localization, and known issues.
4. Require an explicit launch decision; do not publish, upload, sign, or deploy without authorization for that target.
5. Preserve build hashes, release notes, evidence paths, and rollback instructions.
6. Read the installed `docs/evidence-format.md` delivery contract. Use `tools/studio/delivery-tools.mjs package` and `inspect-install` to collect actual payload inventories; neither command is a playtest. Verify all mandatory Windows scenarios, the normal-user install and applicable save/update paths, then register the report with its package manifest and installation inventory. Run `defect-check` and `ready-check` before handing over or requesting publication approval.
7. Require human end-to-end feedback on the exact final candidate, not only automated journeys. After separately authorized publication, verify the actual customer download for every selected channel with its matching delivery receipt. A failed asset/release/support review blocks release until the failed check IDs are explicitly rechecked.

Use `production/builds/` for reproducible build records. Git Desktop remains entirely the user's source-control workflow; this skill never commits, pushes, or requires Git metadata.

Ship-ready and launch transitions freshly recheck earlier release evidence. Late store selection uses `select-channels` with explicit approval, preserving earlier development and the candidate while resetting final approvals/publication authority. Check the chosen store's current requirements; SDK changes still require a new build and verification. Channel selection itself authorizes no accounts, uploads or publication.

For selected Windows signing, never modify a sealed build in place. Follow the installed signed-copy procedure: obtain actual authorization, prepare a separate copy, sign only the approved copied executables/libraries, seal with Windows verification, select the new candidate and repeat final checks. Originals remain valid history. The helper runs no signer and grants no certificate purchase or publication authority.
