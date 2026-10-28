# Definition of done

Codex tailors these exit checks to the real game's approved plan. Record actual
checks through Unreal's independent `tools/unreal/studio.mjs` workflow and retain
readable notes in `evidence-log.md`. A document, passing inventory or structured
receipt cannot replace actual engine/player/human observations. See
`docs/unreal-governance.md`; mandatory checks and user approval are separate.

| Stage / milestone | Required result | Evidence to review | Status / notes |
|---|---|---|---|
| Concept | Player, pitch, platform, core loop, scope, exclusions, and key risks are clear | Approved `design/game-vision.md` and decisions | |
| Preproduction | Technical path, target hardware, architecture, budgets, save approach, and build targets are plausible | `engine-setup.md`, technical design, risk register, and current project inspection | |
| Prototype | Highest-risk assumption has a timeboxed experiment and an honest result | Hypothesis, actual Unreal run/build, result, and pivot/continue decision | |
| Vertical slice | A representative section demonstrates the intended player experience and production path | Playable slice, editor/build evidence, performance observations, human feedback | |
| Production | Approved systems and content are implemented with linked checks | Work queue, feature evidence, current milestone build | |
| Alpha | Required features exist and can be tested end to end | Feature-complete build and system checks | |
| Beta | Required content is present and the game is in final regression/polish | Content inventory, regression, accessibility, language and hardware checks as selected | |
| Release candidate | A Win64 Game **Shipping** candidate meets release requirements | Effective configuration, candidate hashes, Shipping-player checks, clean-Windows prerequisite/first-launch evidence, separately labelled source-bound Editor/automation results, regression, performance and compliance evidence | |
| Ship ready | The final Shipping deliverable installs and runs on clean Windows for its intended players | Verified prerequisite delivery on an approved clean baseline, installed-file identity, actual Shipping start-to-ending-to-exit human playthrough, credits and known issues | |
| Shipment ready | User has reviewed the shipment-ready result | Current ready-check plus explicit approval in Unreal structured state/history | |
| Launch / live | Separately authorized publication and support work is complete | Selected-channel deployment/download, monitoring and support evidence | |
| Complete | The approved release/customer path is verified; selected support duties are finished | Exact released candidate/channels, actual customer installation, known issues and support handover | |

Offline games proceed from authorized launch to complete without a mandatory
live-service phase. At complete, wait for a new user request. At shipment-ready,
handover without publication is a valid stopping point.

Change the affected checks when approved scope, engine, target platform, plugin, candidate, or critical content changes. Preserve previous results and record why a check was reopened.

Apply `docs/unreal-engine.md`'s final Windows release checks at release-candidate, ship-ready, and shipment-ready reviews. Development/Editor output, an untested prerequisite installer, or a launch only on the development PC cannot satisfy them. Missing or failed checks keep the review incomplete or failed.
