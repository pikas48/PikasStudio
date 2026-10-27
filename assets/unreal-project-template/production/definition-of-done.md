# Definition of done

Codex maintains these exit checks from the approved game scope. Tailor them to the real project and record evidence in `evidence-log.md`. A check is not passed merely because its document exists. Unreal projects use these as manual criteria; no PikasStudio CLI automatically certifies them.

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
| Shipment ready | User has reviewed the shipment-ready result | Gate review plus explicit user approval recorded in `studio-state.md` | |
| Launch / live | Separately authorized publication and support work is complete | Selected-channel deployment/download, monitoring and support evidence | |

Change the affected checks when approved scope, engine, target platform, plugin, candidate, or critical content changes. Preserve previous results and record why a check was reopened.

Apply `docs/unreal-engine.md`'s final Windows release checks at release-candidate, ship-ready, and shipment-ready reviews. Development/Editor output, an untested prerequisite installer, or a launch only on the development PC cannot satisfy them. Missing or failed checks keep the review incomplete or failed.
