# Unreal engine setup facts

Codex records observed facts here after inspecting the actual project and installed tools. Unknown means unknown; do not silently treat it as current or compatible.

## Project facts

- `.uproject`:
- Engine association/version from descriptor:
- Installed Editor version/path:
- Selected engine `Engine/Build/Build.version` and how it was observed:
- Project type: Blueprint / C++ / hybrid
- Targets and configurations:
- Platforms and required SDKs:
- Source-control status:
- Build path selected: Editor / UBT / UAT / other

## Current releases, plugins and integrations

Check canonical sources during the actual setup, not just this template's
preferred version or an old record. Record installed and latest separately;
unknown latest/support means unknown. A newer release does not authorize an
upgrade or prove compatibility with the selected project/plugins/toolchain.

| Component | Installed/observed version | Current canonical release/support facts | Source URL and checked date | Selected-project compatibility / follow-up |
|---|---|---|---|---|
| Unreal Editor | | | | |
| Compiler / Windows SDK | | | | |
| Unreal native MCP / toolsets | | | | |
| Nwiro Integration Kit, if selected | | | | |
| Other enabled runtime/editor plugins | | | | |

- Selected integration or normal Editor/build fallback:
- Actual connection endpoint/project/Editor identity and capabilities checked:
- Missing tool or unavailable current-version information and recommended next step:

Do not install or upgrade Unreal, plugins, SDKs, or MCP configuration automatically. Keep actual editor connection checks separate from plugin presence. See `docs/unreal-mcp.md` for Epic's native route and `docs/nwiro-mcp.md` for optional Nwiro setup. Use `tools/unreal/README.md` for bounded facts; a descriptor inventory does not resolve every installed plugin or establish a live connection.

## Approved baseline

- Rendering/features:
- Input:
- Save and recovery approach:
- Performance/memory budgets:
- Approved build targets:
- Open technical risks:
- Last checked (date and machine):
