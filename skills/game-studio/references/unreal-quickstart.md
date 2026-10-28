# Unreal quick start

This guide applies only to Unreal. Unity uses [unity-quickstart.md](unity-quickstart.md).

With only an idea, establish the smallest complete loop, then guide creation of
a separate Unreal project using approved tools. Keep the template outside the
game. Do not require a beginner to choose an architecture or fill technical forms.

1. Create/open the game in its selected compatible Editor and finish first open.
2. Use PowerShell 7.2+ to preview installation from the separate PikasStudio clone:

   ```powershell
   & "C:\path\to\PikasStudio\scripts\install-unreal-project.ps1" `
     -ProjectPath "C:\path\to\MyUnrealGame" -InstallSkills -DryRun
   ```

3. Review the preview, then run without `-DryRun`. Skills can be omitted when
   an installed PikasStudio plugin already supplies them. Existing edits and
   connections are preserved; incoming conflicts need review.
4. Open the game root in Codex with Node 20+ available. Ask `$game-studio` to
   guide this Unreal game from the idea, then `$game-foundation setup-engine`.
   Check the actual project and current compatible tool/integration releases.
   Missing tools are recommendations; installation/upgrades need authorization.
5. Read the installed `docs/unreal-governance.md`. Codex prepares the actual
   plan, explicitly initializes or adopts, then uses `tools/unreal/studio.mjs`
   `status` and `next`. The installer does not create operational state.

Unreal has its own queue, evidence/history, gates, managed UBT/UAT/Automation
runs and release checks. No Unity tool/schema is involved. Design and Markdown
notes remain readable context; populated progress is preserved during adoption,
without automatically certifying old tests or approvals.

The installer copies guidance/tools/roles; it does not install Unreal, plugins
or hooks, change gameplay, run checks, sign or publish. Optional native MCP and
Nwiro setup are in `docs/unreal-mcp.md` and `docs/nwiro-mcp.md`; verify actual
current support and Editor/project identity first. Binary assets use the real
Editor or a verified integration with one writer.

Final delivery needs actual Shipping output and real player, clean-Windows,
hardware and human checks. Shipment-ready can stop at handover. Publication
needs a separate decision and verified actual customer installation per channel.
Template simulations never certify those outcomes.
