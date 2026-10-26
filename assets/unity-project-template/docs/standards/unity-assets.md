# Unity asset standard

Use the live Editor or Unity MCP for scenes, prefabs, materials, and other serialized assets when an Editor is connected. Preserve .meta files and GUIDs. Prototype scenes live under Assets/_Prototypes and cannot be included in production build settings. Record imported or generated assets in the provenance ledger before content lock.

## Detailed guidance

Applies to scenes, prefabs, ScriptableObjects, materials, animation assets, and other serialized files.

- Prefer Unity Editor APIs, Unity CLI, or a configured Unity MCP connection for serialized changes.
- Preserve `.meta` files and GUID relationships. Never regenerate or hand-edit GUIDs casually.
- Do not edit `Library/`, `Temp/`, `Logs/`, `obj/`, generated solution files, or user-local settings.
- Verify references after moving or renaming assets and record the Unity version used.
- Separate prototype assets from shippable assets and record license/provenance for external content.
