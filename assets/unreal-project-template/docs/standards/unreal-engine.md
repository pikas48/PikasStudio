# Unreal Engine project standards

- Respect the repository's existing module, target, plugin, Content, and Config conventions.
- Prefer editor APIs for `.uasset` and `.umap` changes; these are binary editor-managed assets.
- Check `Build.cs`, `Target.cs`, plugin descriptors, and engine compatibility before changing dependencies.
- Keep generated outputs and local caches out of source changes unless explicitly requested.
- Verify C++ changes with the appropriate UBT target and asset/game behavior with suitable Unreal Automation Tests or a real editor run.
- After reflected class/signature/default changes, verify the actual saved assets and a fresh Editor/full target build as appropriate. A Live Coding patch in an existing process is not a release build or proof of existing-instance defaults.
- Verify the real default/start maps, cook inclusion, soft references, localized cultures/fonts and non-asset runtime files in the packaged game. Folder names and successful PIE alone do not establish inclusion or exclusion.
- Check runtime versus Editor-only module/plugin dependencies before delivery. Keep debugging/automation services, credentials and unrelated local settings out of the player; retain private symbols/crash material separately where needed for support.
- If an Editor write times out or disconnects, first inspect the actual result read-only. Do not blindly retry an operation that may already have modified assets.
