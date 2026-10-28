# Unreal Engine optimization

Read the installed `docs/unreal-governance.md` first. After explicit initialize/adopt, Unreal's `production/unreal-studio-state.json` and hash-checked history govern progress. Use `node tools/unreal/studio.mjs status` and `next`; Markdown is readable context. Damaged structured state requires recovery, never a Markdown fallback or reset. Use only Unreal's own `tools/unreal/` tools.

Read `production/performance-baselines.md`, `engine-setup.md`, `build-targets.md`, and `studio-state.md`. Use preplanned Unreal observations and actual measurements; Unity profiling scripts and receipt commands do not apply.

- `perf-profile`, `memory-budget`, `loading-budget`, `build-size`: identify the actual Unreal target/candidate, scenario, hardware/settings, metric/budget, and reproducible capture method. Use Unreal profiling/cook/package data suitable for the task (such as Unreal Insights or platform captures).
- `visual-diagnosis`: collect consistent captures and relevant render/settings context before forming a bounded hypothesis.
- `team-polish`: choose a fixed-scope player-facing improvement and measurable acceptance; keep it subordinate to approved scope.

Preserve baseline and candidate logs/captures under stable project paths. Make a bounded change and repeat the same scenario; compare CPU/GPU/frame time, memory, loading, or package size using the actual metric. Stop at the agreed goal or iteration ceiling. Editor numbers and packaged-player numbers remain distinct.

Specialist diagnostic tools can be used when they explicitly support the Unreal adapter/scenario. Do not assume a Unity-only helper validates Unreal, or infer performance causality from a screenshot.
