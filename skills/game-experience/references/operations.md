# Experience operations

This reference is the Unity branch. For Unreal Engine operations, use [unreal.md](unreal.md) instead.

- `ux-design`: map player goals, flows, states, feedback, recovery, onboarding, and acceptance tests.
- `ux-review`: inspect a playable flow for comprehension, feedback, accessibility, input, localization, and consistency.
- `accessibility-check`: verify remapping, subtitles, text scale, contrast, color independence, motion/audio options, and difficulty support.
- `control-scheme`: define platform input, navigation, rebinding, focus, prompts, and device transitions.
- `onboarding`: introduce the player to the game without hiding critical rules or creating an untestable tutorial.
- `localize`: establish locales, string ownership, expansion limits, fallback behavior, font support, and translation QA.

For localize, follow the installed docs/evidence-format.md coverage contract: capture the selected language IDs before the actual built-player run, then retain language_results for every selected language with its own required player-flow/text-layout scenarios and hashed logs/captures. One language's pass cannot cover another. A changed language set needs fresh verification; ordering alone does not. Do not invent observations or add languages outside the approved profile. A single-language game adds no mandatory localization gate.
