# Unreal Engine production management

Read the installed `docs/unreal-governance.md` first. After explicit initialize/adopt, Unreal's `production/unreal-studio-state.json` and hash-checked history govern progress. Use `node tools/unreal/studio.mjs status` and `next`; Markdown is readable context. Damaged structured state requires recovery, never a Markdown fallback or reset. Use only Unreal's own `tools/unreal/` tools.

Read `production/studio-state.md`, `work-queue.md`, `feature-traceability.md`, `content-inventory.md`, `risk-register.md`, and `decision-log.md`. Use `docs/studio-operations.md`; Unity JSON queues, requirement snapshots, and approval commands do not apply.

- `create-epics`, `create-stories`: derive small outcomes from approved scope with dependencies, concrete player acceptance, and evidence links.
- `estimate`, `sprint-plan`: show uncertainty and choose work that fits capacity, dependencies, current milestone, and risk reduction.
- `sprint-status`, `milestone-review`: compare completed evidence with the current finish line; report blockers and the next decision.
- `risk-review`, `dependency-review`: maintain owners, impact, mitigation/fallback, and review triggers.
- `content-lock`: record the required content and deliberate exceptions before final verification.
- `retrospective`, `tech-debt`: propose evidence-based changes with an owner and release impact.

Keep `work-queue.md` small with explicit dependencies and completion checks. Preserve the approved required/deferred feature/content list and acceptance in the decision history when scope changes. The user approves meaningful scope changes and milestone transitions; Codex maintains records and repeats affected checks. A status claim alone does not complete work.
