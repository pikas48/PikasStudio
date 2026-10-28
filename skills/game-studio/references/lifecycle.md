# Studio lifecycle and gates

The project moves through these stages in order. Reopening needs the actual decision and retained history. A user's new scope decision can change the finish line through the engine's approved plan-change path; do not bypass mandatory evidence by recording a waiver as a pass.

Use the installed project's `production/definition-of-done.md` alongside this lifecycle. It turns the minimum gate evidence below into concrete exit criteria without pretending that a document alone proves the work.

For Unreal projects, use `docs/unreal-governance.md` and the independent `tools/unreal/studio.mjs`. Unity uses `tools/studio/studio.mjs`. Their records and engine adapters are separate.

| Stage | Purpose | Minimum gate evidence |
|---|---|---|
| `concept` | Define the game and its boundaries | Vision, audience, platforms, scope, risks |
| `preproduction` | Prove the plan is technically and creatively coherent | GDD, system map, architecture, budgets, production estimate |
| `prototype` | Retire the riskiest assumptions | Hypothesis, timebox, result, decision |
| `vertical-slice` | Demonstrate representative production quality | Playable slice, pipeline evidence, target-device checks |
| `production` | Build the approved game | Story evidence, milestone status, risk and scope tracking |
| `alpha` | Reach feature complete | All required systems implemented and testable |
| `beta` | Reach content complete | Content lock, localization/accessibility, regression, hardware evidence |
| `release-candidate` | Verify the final release configuration | Same-candidate journey, engine-appropriate automated tests, performance, regression, accessibility, assets, hardware and conditional checks |
| `ship-ready` | Verify a complete delivery package | Clean install, installed-payload identity, smoke journey, credits, known issues and support |
| `shipment-ready` | Development outcome reached | Current approved package/readiness review through the selected engine's ready-check; nothing published automatically |
| `launch` | Publish and monitor | Authorized deployment, known-good artifact, incident readiness |
| `live` | Operate and improve safely | Telemetry, support, patch, and postmortem loop |

Recommended sequence:

1. `concept` → `preproduction` after concept greenlight.
2. `preproduction` → `prototype` after foundation and design readiness.
3. `prototype` → `vertical-slice` only when the prototype retires its stated risks.
4. `vertical-slice` → `production` only when the slice supports a credible estimate and the user sees the required feature/content finish line; preserve that approved baseline through the engine's state process.
5. `production` → `alpha` at feature complete.
6. `alpha` → `beta` at content complete and with test evidence.
7. `beta` → `release-candidate` after compliance and platform checks.
8. `release-candidate` → `ship-ready` after final candidate approval, including actual human launch-to-ending-to-exit feedback on that candidate.
9. `ship-ready` → `shipment-ready` after clean-install/package approval. This is a valid stopping point for a complete shipment-ready game.
10. `shipment-ready` → `launch` only through separately authorized begin-launch.
11. `launch` → `complete` for offline/non-live projects after actual authorized customer-path verification for every chosen channel; live-service projects proceed to `live`, then `complete` after support review.

Ship-ready, launch and live completion freshly recheck their release prerequisites and approvals; changes cannot bypass a failing release requirement through a later gate. Early-stage reopening suspends the previous slice baseline. A separately approved Windows channel change preserves prior game-development milestones and the candidate, but renews release/delivery approval.
