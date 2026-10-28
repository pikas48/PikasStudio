# Optional Nwiro Integration Kit MCP

Use this guide only when Nwiro Integration Kit has been separately obtained and installed for this Unreal project. PikasStudio does not bundle, install, activate, purchase, or configure the plugin. Check the Nwiro setup guide for the current plugin version and engine compatibility before changing project plugins.

Do not assume the intended Unreal 5.8 baseline and Nwiro are compatible. The
vendor installation guide checked on 2026-10-27 listed 5.5/5.6/5.7, not 5.8.
Recheck the current vendor/Fab support matrix on the project PC. If 5.8 is not
supported, explain the real choice: an available compatible integration such
as Epic's native route (`docs/unreal-mcp.md`), normal Editor/build tools, or a
separately approved engine/plugin decision. Do not downgrade or buy a plugin
automatically, and do not treat this dated observation as a preset latest version.

Nwiro exposes Unreal Editor actions over MCP. Its current documentation uses the local endpoint `http://127.0.0.1:5353/mcp`; confirm the endpoint shown by your installed Nwiro version instead of assuming the default. The vendor describes the Integration Kit as a one-time purchase, with AI usage through your chosen provider/client or a supported local model. Third-party model, API, and asset-generation costs are separate. See [Nwiro Integration Kit documentation](https://docs.nwiro.ai/) and [billing FAQ](https://nwiro.ai/pricing).

## Setup

1. Obtain the plugin through its licensed delivery and follow that delivery's instructions. If it offers a Fab redemption, add the plugin to the Unreal project from Fab/Epic Games Launcher. If it provides an archive, close Unreal, extract it according to the included instructions, and place the `NwiroIntegrationKit` plugin folder under the game's `Plugins/` directory; the `.uplugin` file should be at the root of that folder. Keep third-party plugin files in the game project, not in the PikasStudio template repository. Confirm the plugin supports this project's actual Unreal version and review any dependencies it enables.
2. Open the intended Unreal project in the Editor. In **Edit → Plugins**, confirm Nwiro Integration Kit is enabled, and restart the Editor if prompted. Then open **Window → Nwiro Integration Kit**. Its current panel includes an Integrations tab for supported AI tools.
3. Choose one of these Codex paths:

   - **Nwiro panel:** open **Settings → Integrations**, select Codex, install its supported runtime if prompted, then click **Activate** and sign in. Current vendor docs list Node.js 20+ and npm for managed Codex runtime installation on Windows; compatible existing runtimes may be reused. Version-specific behavior can differ, so use the current plugin UI and docs.
   - **Codex desktop/other MCP client:** start/enable Nwiro's MCP server and connect that client to its local endpoint. Nwiro currently documents `http://127.0.0.1:5353/mcp`; confirm the endpoint shown by your installed version. Codex supports HTTP MCP configuration shared by its CLI/IDE clients; a manual user-level entry can be added to `~/.codex/config.toml` (on Windows, the matching file is under the user's `.codex` folder):

      ```toml
      [mcp_servers.nwiro]
      url = "http://127.0.0.1:5353/mcp"
      ```

      Or add it to a trusted project's `.codex/config.toml` when supported by the installed Codex app. Do not commit machine-specific settings unless the team deliberately chooses that policy. The actual port and client setup can vary by Nwiro release; use its current setup panel/docs as authoritative.
4. Reload/restart Codex as required. Confirm the `nwiro` server is connected and inspect the tool list. Ask a read-only question first and verify the connection is acting on the intended open project.
5. For writes, state the intended assets/scope and inspect the proposed operations. Make a backup or ensure the project is under source control. Use one Editor writer at a time; avoid concurrent calls. Review the result in Unreal and run the relevant UBT/UAT/Automation test or play check. Record what actually happened.

## Use boundaries

- Treat the MCP tools as powerful project-editing tools, not a build/test replacement. Do not claim compile, packaged-build, or human-play evidence without running it.
- Keep Unreal credentials and unrelated private data out of prompts. Tool results and project context may be sent to the model/provider selected in Codex; review that provider's data terms.
- Prefer local loopback only. Do not expose the Nwiro server to a network or tunnel unless the vendor documents a secure authenticated configuration and the user explicitly requests it.
- If the server disconnects, stop Editor writes and use normal Unreal Editor or UBT/UAT workflows until the connection is verified again.
- Nwiro's plugin tools and Epic's native Unreal MCP are separate servers. Configure only the integration being used for a task to avoid duplicate/conflicting editor actions.

For the latest [Nwiro installation and integration guide](https://docs.nwiro.ai/installation) and [Codex integration notes](https://docs.nwiro.ai/integration-kit/integrations), follow the docs matching your plugin version. For Codex MCP configuration, see [OpenAI's MCP setup guide](https://learn.chatgpt.com/docs/extend/mcp). For Epic's separate native MCP, read `docs/unreal-mcp.md` and its current official source.
