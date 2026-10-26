# Live Unity control: CLI and MCP

Both integrations are optional. This workflow remains usable on a fresh Unity project, on another PC, and without a connected Editor. Coplay Unity MCP is the already-imported server described at [unity-mcp](https://github.com/CoplayDev/unity-mcp).

## Decision order

1. **Unity CLI** for reproducible status checks, targeted Editor commands, tests, and builds when a supported Unity 6+ Editor is open for this project.
2. **Unity MCP** for richer scene, prefab, component, and asset inspection or edits.
3. **Included scripts** under `tools/unity/` for batch tests, builds, source checks, and evidence.

The order is a capability choice, not a requirement. Never let CLI and MCP mutate the same project concurrently. Acquire `production/.editor-writer.lock`, verify the project path and active scene, and run the smallest relevant verification after every mutation.

## Unity CLI preflight

The CLI is a separate installation from the Unity Editor. On the target PC, check it without changing the project:

Unity describes the CLI as experimental and evolving; use the [official CLI reference](https://docs.unity.com/en-us/unity-cli/unity-cli-reference) for the installed release and the [Pipeline package guide](https://docs.unity.com/en-us/unity-cli/unity-pipeline/unity-pipeline-package) for Editor connectivity.

```text
unity version --format json
unity status --project-path "PATH_TO_PROJECT" --format json --no-banner
```

Also perform the installed CLI's read-only update/changelog check (for current releases this is `unity upgrade --changelog`, or the equivalent shown by `unity upgrade --help`). Report the installed version, latest available version, and release channel. Do not run `unity self-update`/`unity upgrade` automatically; the user must approve an update.

Live Pipeline commands require a Unity 6+ project with the Unity Pipeline package. If the project owner approves that package change, install it through the CLI (`unity pipeline install`); otherwise use MCP or the batch fallback. Do not guess command syntax: use `unity --help` and the installed CLI documentation for that PC.

For every `unity command` mutation, include the explicit project path and caller attribution:

```text
unity command --project-path "PATH_TO_PROJECT" --caller plugin --skill game-foundation
```

If `status` reports no usable Editor, check Safe Mode, sandbox visibility, a mismatched project path, or another writer. Do not install packages or edit serialized files just to make the CLI available.

## Checks

```text
Use `$game-foundation unity-cli-check` for CLI availability, installed-versus-latest version, Pipeline readiness, and the selected live or batch path. Use `$game-foundation unity-mcp-check` to report whether MCP is connected, its installed version, the latest version from its canonical source, Unity compatibility, and the safe CLI/script fallback.
```
