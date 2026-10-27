# Unreal Engine project standards

- Respect the repository's existing module, target, plugin, Content, and Config conventions.
- Prefer editor APIs for `.uasset` and `.umap` changes; these are binary editor-managed assets.
- Check `Build.cs`, `Target.cs`, plugin descriptors, and engine compatibility before changing dependencies.
- Keep generated outputs and local caches out of source changes unless explicitly requested.
- Verify C++ changes with the appropriate UBT target and asset/game behavior with suitable Unreal Automation Tests or a real editor run.
