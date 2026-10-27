# Unity quick start

This guide applies only to Unity. For Unreal Engine, use [unreal-quickstart.md](unreal-quickstart.md).

## Before Codex

Create the project in Unity Hub. Choose the template and Unity version deliberately. If you use Git Desktop, add the project there according to your own workflow; this studio layer does not manage Git. Open the project once so packages import, then close the Editor before the first structural setup pass.

## Install the project layer

From this plugin directory, run:

```powershell
& ".\scripts\install-unity-project.ps1" -ProjectPath "C:\path\to\MyUnityGame" -InstallSkills
```

The installer checks for a Unity project, copies the Codex project layer, and supports dry-run Initialize or Update modes. It preserves populated project records and copies conflicts for review. It does not launch Unity or modify existing gameplay assets.

## First Codex session

Open the Unity project root in Codex. Review and trust the project hook with `/hooks`. Then invoke `$game-studio` with `start this Unity project from zero`.

The first pass should establish the Unity version, render pipeline, target platforms, source-control policy, package baseline, assembly layout, test runner, build matrix, performance budgets, save strategy, and scope. As part of `setup-engine`, inspect the project and Codex session for Unity MCP, compare CLI and MCP versions with their current canonical releases and Unity compatibility, report what is missing or outdated, and suggest setup or upgrade options for your approval; do not install either integration automatically. Use `$game-foundation` for the technical setup and `$game-vision` for product decisions.

## Unity-safe boundaries

Do not edit `Library`, `Temp`, `Logs`, `obj`, generated solution files, or user-local settings. Prefer Unity Editor APIs, the Unity CLI, or the Unity MCP integration for scenes, prefabs, serialized assets, and package changes. Run a real Unity compile or test when a change affects Unity code or serialized data.

## Recommended first prompts

```text
Use $game-studio to start this Unity project from zero.
Use $game-vision to create the concept-greenlight brief.
Use $game-foundation to bootstrap the Unity project and build matrix.
Use $game-foundation setup-engine to inspect Unity CLI, Pipeline, and MCP availability and suggest any optional setup.
Use $game-prototype to identify the riskiest assumption and timebox a prototype.
```
