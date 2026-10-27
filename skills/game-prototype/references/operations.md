# Prototype operations

This reference is the Unity branch. For Unreal Engine operations, use [unreal.md](unreal.md) instead.

Each prototype produces a hypothesis record, timebox, success metric, experiment build/scene, observed result, and promote/pivot/discard decision. Human observations are evidence only when a person actually played the build.

- `prototype-plan`: state one risky hypothesis, success metric, timebox, owner, and disposable boundary.
- `prototype`: implement only enough to answer the hypothesis in `Assets/_Prototypes/<experiment>/`, run the experiment build, and record the result and limitations.
- `prototype-review`: compare observed evidence with the hypothesis and decide continue, change, or discard.
- `promote-or-discard`: identify code and assets safe to promote, rewrite, archive, or delete with user approval.
- `vertical-slice-plan`: select a representative slice and define final-quality evidence across all departments.
- `vertical-slice`: build and verify the representative player journey through the real content, test, performance, and build pipeline; record placeholders and replacement owners.
- `gate-check`: evaluate the vertical-slice gate and expose missing evidence rather than smoothing over it.

Read installed docs/studio-operations.md and docs/evidence-format.md for negative hypotheses. Retain actual failed observations and their build, pre-run snapshot, logs and times. Prepare a later matching prototype-decision review with outcome pivot/discard and explicit failure_ids, then request the user's informed choice before resolve-prototype. This records an experiment outcome, not a claim that the mechanic works; scope changes and advancing the milestone still have their own approvals. A missing run, compilation error or unobserved result cannot satisfy the experiment gate this way.
