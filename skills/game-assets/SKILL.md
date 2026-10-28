---
name: game-assets
description: Define, produce, audit, license, import, and optimize game art, audio, VFX, shaders, and other assets. Use for asset pipelines and provenance, not gameplay or UX decisions.
---

# Game Assets and Provenance

Make assets shippable, traceable, performant, and legally usable.

## Engine route

If there is only an idea and no engine project yet, use the user's explicitly chosen engine, or explain a recommended engine and ask for the choice. Use that engine's vision/design route to establish the smallest loop, then guide project creation through its foundation route. Do not default to Unity, invent installed versions, or require the beginner to choose unfamiliar architecture. Installing an engine, SDK or paid integration still needs approval.

Identify the engine from the actual project descriptor (`.uproject` for Unreal, or Unity's project folders/version file). For **Unreal Engine**, read [references/unreal.md](references/unreal.md), complete the selected operation there, and skip the Unity workflow and its operation references below. For **Unity**, continue below. Resolve an ambiguous project identity before engine changes.

## Unity workflow

1. Select `art-bible`, `asset-spec`, `asset-audit`, `license-audit`, `import-budget`, `audio-pipeline`, or `asset-admission`.
2. Read [references/operations.md](references/operations.md).
3. Keep source, generated, normalized, and admitted project assets distinguishable.
4. Preserve licenses, hashes, provider receipts, prompts, source provenance, and review status in `production/asset-ledger.json`; use `production/content-inventory.json` for levels, encounters, dialogue, and placeholders.
   Cover all potentially shipped non-code assets, arbitrary StreamingAssets payloads and native libraries, not only common art extensions. Use one reviewed folder entry with a files/hash manifest for related authored assets rather than a license form per file. Direct and locked transitive packages need version-bound ownership/license entries or explicit reviewed non-shipping exclusions. Read the installed evidence contract; the read-only asset-inventory helper collects folder hashes but never grants a license.
5. For local game-dev asset work, use the available `$game-asset-production` and `$game-asset-vendoring` routes when installed. If they are unavailable, use a documented manual import/admission step and create the same ledger receipt. Never treat a preview or raster inspection as proof of final human quality.

Existing authorization to implement a feature covers ordinary authored-asset creation and admission within its approved scope. Ask for new authority for paid jobs, purchases, restrictive/unclear licenses, external downloads outside that scope, credentials, or publishing. Do not require repeated approval for each routine authored asset.

Package admission must include the actual active package.json in its file coverage and package_identity tied to the resolved name/version/reference/locked commit and license receipt. Use the installed read-only package-identity helper; unrelated project files or stale caches are not package evidence. Never edit generated caches. A failed ownership/asset review remains blocking until explicitly rechecked.

For built-in/external local packages use the actual Editor export and its portable metadata copies, following the installed evidence contract. Do not label runtime packages non-shipping to bypass missing metadata or licensing review.

Check runtime Resources and actual build dependencies before excluding test/editor/prototype folders. Repeating unchanged package discovery preserves ownership; changed metadata, commit or license requires review. Actual external local contents contribute to source freshness, independently of the license record.

Retain license_sha256 for ordinary admitted assets (package_identity already binds package proof). Before a passed candidate asset-audit capture the ownership snapshot through the installed helper and review those exact facts. Known shipped package/plugin facts override a non-shipping claim. Routine notes or unchanged rediscovery do not require another rights decision.
