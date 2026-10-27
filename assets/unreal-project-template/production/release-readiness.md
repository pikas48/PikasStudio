# Unreal release readiness

## Candidate and approved delivery

- Source/content identity and actual Unreal version:
- Actual Win64 Game target / verified **Shipping** configuration and cooked maps:
- Plugins/SDKs and packaging method:
- Fresh output and package-file inventory/hashes:
- Selected Windows channels:
- Original / signed-copy identity if signing is approved:

Follow the final Windows release checks in `docs/unreal-engine.md`. Final approval requires the actual Shipping package. Keep Editor/Development automation evidence labelled with its own target/configuration/source; it does not prove execution in the Shipping player.

## Windows prerequisites and first installation

- Required runtime components/versions and their source:
- Delivery method for each selected channel (prerequisite installer, app-local, or channel-provided):
- How that delivery mechanism actually installs/provides them; installer/channel logs and result:
- Clean baseline identity, Windows version/architecture, and runtime versions before/after:
- Evidence the baseline has no Unreal/development tools or existing non-OS prerequisites masking missing delivery:
- Exact tested Shipping package/channel and installed-file identity:
- Normal-user first launch, core-loop, exit/recovery results and game logs:
- Result: unverified / incomplete / failed / passed; missing checks or defect IDs:

A separate folder or fresh user profile on the development PC is insufficient. Use an approved clean Windows VM/image or clean PC; leave the user's normal machine intact. Merely bundling a prerequisite installer is insufficient without observing the delivery/installation path and launch. Missing or failed Shipping/prerequisite evidence blocks readiness. Keep VM prerequisite checks distinct from real hardware/performance verification.

## Current-candidate evidence

| Requirement | Exact candidate / environment | Evidence | Remaining issue / risk decision |
|---|---|---|---|

Cover required scope/content, automated checks, regression, performance, hardware, selected languages/accessibility, licenses/credits, saves/recovery, and conditional online/purchase/privacy checks. Verify separate clean install, installed-file identity, and actual human start-to-ending-to-exit feedback.

## Decisions

- Candidate review and user approval:
- Package / shipment-ready review and user approval:
- Separate publication authorization and its exact candidate/channels:
- Actual customer download/install evidence after publication:
- Known-good release, rollback, support, and known issues:

Changed candidate/channel/scope renews affected checks and approval. Shipment readiness does not authorize publication.
