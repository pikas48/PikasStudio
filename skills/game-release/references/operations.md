# Release operations

This reference is the Unity branch. For Unreal Engine operations, use [unreal.md](unreal.md) instead.

Release work separates artifact preparation, signing, submission, publication, customer-path verification, rollback, and support. A local build is not publication evidence.

First aim for the shipment-ready milestone: repeat all relevant quality checks on the final release configuration, package it, verify a clean install and installed-file identity, and run ready-check. Only separately authorized begin-launch starts publication. Offline/non-live projects may stop at shipment-ready until delivery is requested; do not add live services to force completion.

Retain future customer-verification recovery duties at shipment-ready without requesting that work before publication permission; perform them after authorized begin-launch. Publication permission must follow the current release-candidate and ship-ready approvals in protected decision order, so a channel/candidate round trip after reset needs new approval to publish. Identical selections and actual same-release rechecks do not create new permission prompts. Customer pre-run snapshots bind the current grant and final approval IDs; older observations stay historical. Default completed-release defect checks reuse the applicable launch/live milestone's matching, unexpired exceptions while still rejecting changed/critical/blocker bugs. See the installed evidence contract; Codex owns the bookkeeping.

Every final transition reevaluates release prerequisites; newly failing budgets/checks block shipping or completing launch despite an earlier approval. Use the approved select-channels command for later direct/Steam/Epic/Microsoft Store choices. It preserves earlier milestones and the current candidate, resets final release approvals and invalidates prior publication authority. Review current channel requirements; adding an approved SDK that changes source still needs a fresh candidate. See installed docs/studio-operations.md; no channel choice alone authorizes account setup, spending, upload or publication.

Before handover, save setup must still match the profile; save-related results must match the actual current policies/version and declared test files. An approved major-bug exception covers its retained definition, not any future problem with the same ID. Shipment-ready is a status after ship-ready approval, so its default bug check uses that existing milestone. Retired damaged failures still require the actual post-recovery recheck and renewed affected approvals; recovery alone cannot certify readiness.

Final hardware proof must cover every selected minimum/recommended Windows PC configuration in production/hardware-matrix.json, and localization proof every selected language, with per-entry actual scenarios and hashed logs. Meaningful changed definitions invalidate old verification. Codex maintains these records and explains any untested support claim before a real user risk decision. Default gate-check at shipment-ready and --gate shipment-ready evaluate ship-ready plus its fresh prerequisites; the read-only alias grants no extra approval or publication authority.

- `release-checklist`: verify code, content, tests, performance, localization, accessibility, legal, build identity, known issues, rollback, and support artifacts against the configured profile.
- `launch-checklist`: verify store, support, telemetry, deployment, pricing, platform, communication, and rollback readiness.
- `package-sign`: create or verify deterministic packages and signatures without exposing credentials.
- `store-readiness`: prepare store copy, screenshots, trailer, ratings, privacy, support, and regional metadata.
- `changelog`: summarize user-visible changes from verified stories and builds.
- `patch-notes`: document fixes, known issues, compatibility, and player actions.
- `rollback-plan`: define last-known-good artifact, trigger, operator, communication, and verification.
- `hotfix`: triage a release issue, bound the fix, verify, package, and record rollback and communication.
- `day-one-patch`: decide what ships in the base build versus a verified day-one update.
- `team-release`: coordinate release engineering, QA, store, support, communications, and final approval.

Package-sign must inspect the final ZIP contents or directory, not only its header or a separate source copy. Preserve relative player/companion paths and verify the actual installed bytes at a separate absolute Windows path. Never sign a sealed original in place: use tools/studio/signing.mjs prepare with approver/reason/confirmation to copy the original release build, the separately approved real signing tool on that copy only, then seal and verify. Preparation records exact permission without running a signer. Sealing checks copied layout, unchanged non-selected files, preserved non-signature PE image bytes and actual Windows Authenticode reports before registering a new build. Select that signed build as candidate and repeat final checks; original receipts/binaries remain unchanged. Unsupported certificate/PE layouts or untrusted signatures are blockers, not reasons to bypass the check. Distribution-verification additionally records the actual store/depot/download identity and customer observations. Publication still needs explicit authorization, even when all local checks pass.
