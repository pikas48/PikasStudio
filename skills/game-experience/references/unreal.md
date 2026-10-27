# Unreal Engine player experience

Read the approved vision/design, `production/player-journey.md`, `test-coverage.md`, and `studio-state.md`. Follow `docs/studio-operations.md` and use Markdown evidence rather than Unity scene/prefab or receipt workflows.

- `ux-design`, `ux-review`, `onboarding`: map player goals, screen states, feedback, error recovery, and comprehension; inspect the actual playable Unreal flow.
- `control-scheme`: inspect the project's input framework and actual keyboard/mouse/controller mappings. Plan navigation, rebinding, device changes, focus recovery, and correct prompts.
- `accessibility-check`: verify selected text, contrast, subtitles, motion/audio, remapping, and difficulty options in the actual game.
- `localize`: use the project's Unreal localization pipeline and approved language list. Check expansion, fonts, layout, fallback, and important player flows in every selected language.

Inspect the existing UI framework (for example UMG, CommonUI, or Slate) before changes. Use the actual Unreal Editor/verified integration for UI assets, and preserve gameplay/presentation boundaries. Record candidate, hardware/settings, scenario, expected/observed behavior, and logs/captures in `production/evidence-log.md`. Do not invent screenshots or let one language's pass stand for all languages.
