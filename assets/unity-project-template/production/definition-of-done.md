# Definition of done by stage

## Prototype

- The stated risky hypothesis was tested within the timebox.
- The result is recorded with a build, scenario, and observed outcome.
- The user chose continue, change, or discard.

## Vertical slice

- The representative player loop works through the real content and build pipeline.
- Art, audio, UI, input, save, accessibility, and performance risks have evidence or explicit exceptions.
- The slice supports a credible estimate for production.
- Required features/content and player-facing acceptance are listed before approval; the milestone saves the approved finish line. Later scope or check changes require approval and affected rechecks.

## Production milestone

- Stories meet acceptance criteria and have tests or reproducible verification.
- Scope, dependencies, risks, save impact, localization, and release notes are reviewed.
- The milestone build and regression result are identified.

## Alpha

- All required features are implemented and testable.
- Save migration, recovery, input, accessibility, and critical platform paths have evidence.
- No unresolved release-blocking architecture or security risk is hidden as technical debt.

## Beta

- Content is locked except for approved fixes.
- Localization, accessibility, hardware, regression, and soak evidence are recorded.
- Known issues have severity, workaround, owner, and release decision.

## Release candidate

- The artifact has a reproducible build recipe and is tied to a source fingerprint, Unity version, package lock, configuration and target. Byte-for-byte deterministic binaries are not assumed.
- Signing, store/compliance, privacy, support, telemetry, and rollback checks are complete.
- Both Editor test modes and built-player journey, regression, performance, accessibility, asset and hardware checks reference the final release candidate. Profile-specific checks are repeated, not inherited from an earlier beta build.
- A human plays this candidate from launch to ending and exit, with actual clarity/enjoyment/completeness feedback, tracked follow-ups and no unresolved blockers. Automated-only gameplay cannot satisfy this check.
- The user explicitly approves the candidate, not publication yet.

## Shipment ready

- The actual delivery package installs/extracts cleanly with fresh user data and its installed payload matches the candidate files.
- On every target the packaged player reaches the complete loop/outcome, handles retry and exits; credits, attribution, known issues and support instructions are present.
- ready-check passes; the user approves ship-ready. State stops at shipment-ready and no external publication happens automatically.

## Launch and completion

- The intended storefront/distribution channel accepted the approved artifact, or the authorized direct delivery reached its actual customer path. Package preparation alone belongs to shipment-ready, not published completion.
- Every selected channel has a matching customer release/download receipt and installed-player verification after authorization for the exact candidate and channels.
- A fresh install on a clean user-data location launches, reaches the main loop, completes the smoke journey, and exits on every selected target.
- Known issues, support contact, rollback artifact, credits, attribution, and customer-facing notes are recorded.
- A patch or rollback rehearsal preserves save compatibility where saves are enabled.
