# Unreal quick start

This guide applies only to Unreal Engine projects. Unity projects use [unity-quickstart.md](unity-quickstart.md).

1. Create or open a project with the Unreal Editor version you intend to ship with. Confirm its `.uproject` descriptor and let the Editor complete its first open.
2. Clone PikasStudio separately from the game project. From PowerShell 7, preview the project layer installation:

   ```powershell
   & "C:\path\to\PikasStudio\scripts\install-unreal-project.ps1" `
     -ProjectPath "C:\path\to\MyUnrealGame" -InstallSkills -DryRun
   ```

3. If the preview is correct, run again without `-DryRun`. `-InstallSkills` copies the thirteen PikasStudio skills into the project; omit it only when an installed PikasStudio plugin already supplies those skills.
4. Open the game project root in Codex. This Unreal starter does not install project hooks.
5. Read `docs/studio-operations.md` and `docs/unreal-engine.md`. Start with `$game-studio` and describe the idea and actual Unreal version; use `$game-foundation` to establish the technical baseline.

If you own and install Nwiro Integration Kit, use the optional connection instructions in `docs/nwiro-mcp.md` to let Codex interact with the open Unreal Editor.

The installer adds Unreal project guidance and Markdown records. It does not add game code, Unreal plugins, project hooks, or engine-specific CLI automation. PikasStudio's current `tools/studio` governance CLI, validation scripts, and included build helpers are Unity-specific; use the written workflow and real Unreal tool output for Unreal projects.

For each editor-managed asset change, verify the project identity and use the Unreal Editor or a compatible configured integration. Use UBT/UAT or the Automation Framework for relevant checks, based on the installed engine's help. Do not claim Unreal validation occurred unless the actual command/editor result is captured.
