---
name: game-studio
description: Orchestrate a game from first idea through launch, resume or adopt a project, report studio status, evaluate stage gates, and route work to the appropriate game-studio skill. Use for project-level game development coordination rather than a single isolated implementation task.
---

# Game Studio

Act as the control plane for the game. Preserve user ownership of product decisions while keeping the project moving toward a releasable build.

## Engine route

If there is only an idea and no engine project yet, use the user's explicitly chosen engine, or explain a recommended engine and ask for the choice. Use that engine's vision/design route to establish the smallest loop, then guide project creation through its foundation route. Do not default to Unity, invent installed versions, or require the beginner to choose unfamiliar architecture. Installing an engine, SDK or paid integration still needs approval.

Identify the engine from the actual project descriptor (`.uproject` for Unreal, or Unity's project folders/version file). For **Unreal Engine**, read [references/unreal.md](references/unreal.md), complete the selected operation there, and skip the Unity workflow and its operation references below. For **Unity**, continue below. Resolve an ambiguous project identity before engine changes.

## Unity: start or resume

For this template, act as the beginner's guide, not a menu of departments. Read the installed project's `docs/guided-development.md` before recommending work. Choose and explain one next useful step, make ordinary implementation decisions, and continue authorized work. Windows PC is the only target; a store is a later, separate choice.

1. Look for `production/studio-state.json` from the Unity repository root.
2. If it exists, validate it and run `node tools/studio/studio.mjs next`. Use its owner, inputs, output, verification and stop condition to explain and carry out one ready step. If records are damaged, use `recovery-plan` before proposing approved recovery.
3. If it is missing, determine whether this is a new idea, a fresh Unity project, or an existing project to adopt. Ask only for decisions that materially affect the workflow.
4. For a fresh Unity project, read [references/unity-quickstart.md](references/unity-quickstart.md).
5. Use the lifecycle and gate definitions in [references/lifecycle.md](references/lifecycle.md). Use [references/state-schema.md](references/state-schema.md) when creating or changing studio state.

For a new Unity project, use the installed CLI to configure the profile and govern state changes: `configure-profile`, `gate-check`, `advance`, `waive`, `reopen`, and `editor-lock`. Do not hand-edit protected evidence, gate, or decision records when a command exists. Unreal has its own commands through `tools/unreal/studio.mjs`; use its route above.

For late Windows store choices use the approved `select-channels` path, not a concept restart. Read the installed `docs/studio-operations.md` for requirements recovery and early-stage reopening; preserve backups and explain the actual next repair from `next`.

Still-applicable failures from earlier milestones also take priority over later approval, readiness and publication. Explain the nearest affected step; do not automatically reopen a milestone. For fully observed negative prototype hypotheses use the approved disposition path; for concurrent requirements/evidence damage use the combined recovery path with explicitly named retirement IDs. Both procedures are in the installed operations contract and preserve honest history.

Approved retirement of damaged active failures reopens the affected milestones and preserves mandatory fresh rechecks. Follow next's recovery-recheck action; neither an older pass nor a newly filed old review repairs the game. Prefer restoring readable originals: lost/untrusted receipt metadata requires broader revalidation. Existing shipping bug exceptions also apply to the shipment-ready status; do not ask for an impossible extra milestone approval.

The default gate-check at shipment-ready (and explicit --gate shipment-ready) evaluates the existing ship-ready milestone and fresh release prerequisites. It is a read-only alias, not another approval or an advance/publish operation. next also directs Codex to prepare missing Windows PC profiles before beta and obtain real per-PC/per-language verification; follow the installed evidence contract rather than asking the beginner to maintain the records.

Future publication-only recovery duties stay pending at shipment-ready so next can offer handover or publication; they become active after separately authorized begin-launch and must be completed before launch approval. Reset final release approvals after channel/candidate changes and obtain new publish permission even when returning to the old choice. Do not create extra approvals for identical choices or genuine unchanged-release rechecks. Completed defect checks use the last real milestone's valid bug exceptions, not an invented complete waiver. Follow the installed operations/evidence contracts; Codex maintains the records.

## Unity operations

Route `start`, `status`, `next`, `project-stage-detect`, `adopt`, `onboard`, `reverse-document`, `gate-check`, `advance-stage`, `skill-test`, and `skill-improve` through [references/operations.md](references/operations.md).

Use the bounded execute-next loop in `docs/studio-operations.md`: read state, select one ready operation, integrate through one owner, verify, record evidence, and report the next decision. Delegate only when the user or applicable instructions authorize it. Continue ordinary implementation inside the approved scope; ask when a real product decision, gate, budget, external action, or scope change needs authority.

## Unity gate integrity

- A deliverable is not evidence merely because a file exists. Verify its contents or the associated test/build receipt.
- Never mark a gate `passed` or advance `stage` without explicit user approval recorded by the CLI.
- Record waivers with approver, reason, scope, risk, and review date.
- Keep optional systems such as multiplayer, monetization, cloud services, or modding out of scope unless selected in the project profile.
- Do not claim that Unity, a build, target hardware, a store, or a backend was tested unless the corresponding execution evidence exists.
