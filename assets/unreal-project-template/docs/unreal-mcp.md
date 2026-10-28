# Optional Epic Unreal MCP

Use this path only after confirming the selected engine actually includes it.
Epic documents native MCP as experimental in Unreal 5.8. Read the current
[Epic setup guide](https://dev.epicgames.com/documentation/unreal-engine/unreal-mcp-in-unreal-editor)
before proposing changes; do not assume the latest release or install anything
automatically. Nwiro is a separate optional route, not a required purchase.

## Setup and safe connection

1. Confirm the intended project and obtain approval for plugin/config changes.
   Epic's setup enables **Unreal MCP** plus **All Toolsets**; the registry
   dependency is separate from the server's connection status.
2. Use the installed version's server controls and read its actual endpoint.
   Epic's documented default is `http://127.0.0.1:8000/mcp`, not Nwiro's port.
3. Generate the Codex client entry with
   `ModelContextProtocol.GenerateClientConfig Codex`, or carefully merge the
   endpoint into the existing trusted project configuration. Epic's TOML
   generator does not overwrite an existing file. Preserve existing config;
   do not delete it just to rerun the generator.
4. Reconnect Codex, discover available tools, and make a read-only project check.
   Native MCP can advertise discovery meta-tools rather than every action;
   follow its actual tool list before assuming an action is missing.
5. Name the assets and intended change before writing. Use one Editor writer,
   retain a recovery point, and verify the actual saved result and relevant
   compile/test/package outcome. A connection is not game-quality evidence.

Keep this local. Epic documents no server authentication and warns against
remote exposure. Never add a tunnel or change listener/network permissions as
routine setup. Before shipping, inspect the effective runtime plugin/module
and configuration set: native MCP has runtime-capable modules. Do not infer
that every enabled development integration is Editor-only or automatically
absent from the player. Verify that unapproved tools/endpoints, credentials,
provider prompts, debug data and local settings are absent from delivery.

The correct general [Codex MCP configuration guide](https://learn.chatgpt.com/docs/extend/mcp)
describes project-scoped entries. Local configuration belongs to the actual
game/PC and must not become a preset endpoint or credential in this template.
