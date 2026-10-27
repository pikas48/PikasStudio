# Control-plane operations

This reference is the Unity branch. For Unreal Engine operations, use [unreal.md](unreal.md) instead.

## Operation contract

Every operation must state its trigger and owner, read the current state/profile, inspect dependencies, write the named artifact, run the smallest relevant verification, and report blockers plus the next decision. Do not claim a gate from a document alone. Use one integrator for state and live Editor writes.

## `start`

For a fresh Unity project, inspect the Unity folders and actual Editor/package version, create or complete `production/studio-state.json`, capture the one-sentence idea, audience, target, profile questions, must-have loop, risks, and exclusions, and recommend the smallest next workflow. Output/update the concept brief and profile draft; do not create gameplay code yet.

## `status`

Validate the Unity state file and summarize stage, gate, current work, blockers, risks, evidence, and next gate criterion.

## `next`

Use stage, gate, profile, traceability, blockers, and risks to select one ready operation. Prefer unblocking a gate or retiring a high-risk assumption over creating more backlog. Return owner, inputs, exact output path, verification, and stop condition.

Start with `node tools/studio/studio.mjs next`. Maintain a small production/work-queue.json, not a giant speculative backlog: dependencies, current-stage work and actual completion checks determine readiness. Treat its recommendation as a starting point, then choose the concrete output path and perform the bounded work. Address failed checks before new features. At shipment-ready present the publication/handover choice; complete waits for a new request and live reviews support rather than automatically publishing again.

Recovery does not bring launch forward: at shipment-ready retain future distribution-verification duties but wait for the actual publish decision, then carry out those rechecks. Current publication permission follows the current final approval records; returning to an old store/candidate after approval reset never revives an old grant. Default completed-release bug checks use launch (offline) or the selected live milestone and retain valid exceptions; no complete waiver or new development is implied. Details are in the installed operations/evidence contracts.

## `project-stage-detect`

Inspect design, source, assets, tests, builds, and production records. Report evidence-backed findings and confidence; do not mutate state automatically.

## `adopt`

Inventory an existing project, identify current engine and platform facts, reverse-document architecture and gameplay, create a risk register, and propose a stage. The user approves the adopted stage.

## `onboard`

Explain the project structure, workflow, active milestone, conventions, and how to resume work. Keep it concise enough to use at session start.

## `reverse-document`

Document behavior from code and assets, distinguishing observed facts from inferred intent and unknowns. Link each claim to a file, symbol, asset, test, or capture.

## `gate-check`

Evaluate one named gate against its profile-selected requirements, receipt integrity, freshness, candidate build, blockers, and traceability. Record a gate report under `production/` and recommend pass, fail, or waiver. Never advance the gate implicitly.

## `advance-stage`

Only after the user approves a passed or validly waived gate, call the CLI `advance` command, update the stage, and record the decision. If a gate must be reopened, use `reopen`; do not overwrite historical receipts.

Fresh ship-ready/launch checks include release prerequisites; an earlier pass cannot override a newly failing check. For a later Windows channel decision use `select-channels` with approval, then review current store requirements and renew final approvals without restarting concept. Missing/damaged baseline recovery uses `recovery-plan` and approved `recover-requirements`; follow the installed operations contract, preserving originals and history.

Do not skip newer failures during concept, planning or prototypes. Explain the observed issue and recheck it, or route a fully observed negative prototype hypothesis through the explicitly approved resolve-prototype outcome. When both requirements and later receipts are damaged, show recovery-plan and authorize recover-requirements with reviewed --retire-ids in one transaction; do not silently drop unrelated records.

## `skill-test` / `skill-improve`

Use a realistic request to verify routing and outputs, then make the smallest evidence-supported skill correction. Keep test artifacts outside the game project.
