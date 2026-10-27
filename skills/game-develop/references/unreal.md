# Unreal Engine development

Read `production/studio-state.md`, `work-queue.md`, `feature-traceability.md`, the selected story/specification, and `docs/architecture/technical-design.md`. Use `docs/studio-operations.md` and Markdown evidence; Unity receipts/helpers do not apply.

- `story-readiness`: check approved player behavior, bounded systems/assets, dependencies, acceptance criteria, and a verification plan.
- `dev-story`: implement the smallest complete change within the actual Unreal Source/Content/Config conventions. Use the Editor or verified Nwiro/native MCP tools for binary assets and inspect the actual project identity before writes.
- `story-done`, `code-review`: review correctness, regressions, save/asset impact, and current-candidate evidence. Update `production/test-coverage.md`, `defects.md`, and feature/content links. Close the queue task only after its real completion check.
- `team-combat`, `team-ui`, `team-audio`, `team-narrative`, `team-level`: coordinate the relevant domains through one owner. Delegate only when the user or applicable instructions authorize it; use available Unreal-capable roles rather than Unity specialists.

Verify changes through the project's supported Unreal compile/editor/Automation Framework path and, where relevant, a packaged-player run. A source compile and a human playthrough are separate observations. Record exact methods, outcomes, files, and limits in `production/evidence-log.md`.

Changing required player behavior needs a scope decision and affected rechecks. Missing design, asset, UX, or architecture choices return to their owning Unreal skill branch.
