# Unreal Engine prototypes and vertical slices

Read the installed `docs/unreal-governance.md` first. After explicit initialize/adopt, Unreal's `production/unreal-studio-state.json` and hash-checked history govern progress. Use `node tools/unreal/studio.mjs status` and `next`; Markdown is readable context. Damaged structured state requires recovery, never a Markdown fallback or reset. Use only Unreal's own `tools/unreal/` tools.

Read the current vision, `production/studio-state.md`, `risk-register.md`, and `docs/unreal-governance.md`. Store experiment reports under `production/prototypes/` and real observations in `evidence-log.md`; Unity prototype paths and disposition commands do not apply.

- `prototype-plan`: choose one risky hypothesis, timebox, success measure, owner, and disposable boundary.
- `prototype`: use an isolated project or an explicitly scoped Unreal map/content area following existing conventions (for example `Content/_Prototypes/<experiment>/`). Keep any C++ experiment within an approved module boundary. Build/run only enough to observe the hypothesis.
- `prototype-review`, `promote-or-discard`: compare the actual result with the hypothesis, distinguish a broken run from a negative result, and present continue/pivot/discard with preserved evidence. Obtain approval for scope changes or destructive removal.
- `vertical-slice-plan`, `vertical-slice`, `gate-check`: demonstrate a representative player journey and the real art/content/build/test/performance pipeline; review against `production/definition-of-done.md` and record the user's stage decision.

Inspect Unreal cook/package maps, references, and inclusion settings before shipping. A prototype folder name does not exclude referenced assets from a cooked build. Promote content deliberately through the Editor, and preserve honest failed observations and later rechecks.
