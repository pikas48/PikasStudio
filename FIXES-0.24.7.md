# Version 0.24.7 — repair batch J

Status: **verified: 328/328 full-suite and 5/5 normal-PATH related checks passed.** Autonomous review/fix cycles continue; actual project/engine testing remains deferred.

## J01 — accepted imported fields can prevent future plan updates (P2)

Unreal plan admission accepted own `constructor` and `__proto__` fields, including imported metadata. Initial history stored the whole plan successfully, but subsequent field changes or removal could fail the journal's protected-path check. A disposable before-fix probe initialized such a plan and then could not remove its own `constructor` field through an approved update.

Plan validation now rejects these field names recursively before initialization or update writes. Ordinary text values and IDs containing those words remain supported. Intact records admitted by older versions can still be repaired through the existing revision-checked `update-plan` path. The journal records a replacement of the containing object when removing its older unsupported own keys, preserving earlier immutable history and retaining the ban on unsafe journal path segments. Product/scope changes still require approval; this repair does not bypass completion, corruption or revision guards.

The regression covers both keys at the root, in the profile and inside nested metadata arrays; rejection before writes; valid literal words and an ID; intact legacy snapshots; required approval/current revision; successful later updates; unchanged original journal bytes; and rejection of unsafe path segments in separately corrupted fixtures.

## J02 — inherited JavaScript members break ordinary JSON field deltas (P2)

The journal used inherited-property membership when comparing JSON objects. Adding or removing an ordinary own field such as `toString`, `valueOf` or `hasOwnProperty` inside an existing metadata object could attempt to hash the inherited JavaScript function and fail. The first broad probe added/removed entire parent objects and passed; a corrected field-level probe reproduced the failure for all three names. This distinction and both outputs are retained in local evidence.

Object comparison now checks own fields. One regression adds, changes and removes eight such names, reloading and reconstructing protected history after each operation; the original event remains unchanged. These are ordinary JSON data keys, so they are supported rather than newly forbidden.

## Validation and boundaries

Two focused cases pass. **328/328 full-suite passed**, zero failed/skipped/cancelled (185 Unity, 96 Unreal workflow, 35 template/session/installer, 12 Unreal facts). **5/5** related cases pass on normal Windows PATH (PowerShell 7.6.9); main suite used Node 24.22.2 and bundled PowerShell 7.6.5. All **164 runtime files** stayed unchanged through tests and match final hashes. Static syntax/configuration/import/link/skill checks pass (316 files; 48 JavaScript, 25 PowerShell, 29 JSON/asmdef, 43 TOML, 13 YAML, 13 skills, 142 imports and 121 local links), as do seeded-state, inventory/version and whitespace checks. Exact evidence is sealed under `.cache/nonstop-review-2026-11-04/batch-J-0.24.7/`; continuation is in [HARDENING-STATUS.md](HARDENING-STATUS.md). Previous verified batch I is independently sealed at 326/326 and 5/5 normal-PATH related cases under `.cache/nonstop-review-2026-11-04/batch-I-0.24.6/`.

No history schema change, previous-event rewrite or automatic approval is introduced. These deterministic disposable fixtures do not certify actual engine/game/player, hardware, signing or customer behavior. No installation, publication, spending, external message or Git history operation occurred.
