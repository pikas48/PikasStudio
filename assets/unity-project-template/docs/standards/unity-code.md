# Unity code standard

Keep runtime code under Assets/_Game/Runtime, editor code under Assets/Editor, and tests under Assets/Tests. Use asmdefs to prevent accidental cross-layer references. Do not hand-edit serialized Unity YAML while a connected Editor can perform the same change. Verify compile errors before recording a receipt.

## Detailed guidance

Applies to runtime and editor C# under `Assets/_Game/**`.

- Preserve the approved architecture and keep one bounded story per change.
- Keep tunable values in data assets or serialized configuration when designers need to change them.
- Keep UI and presentation out of authoritative gameplay state.
- Avoid per-frame allocations in code identified as a hot path; measure before optimizing elsewhere.
- Add or update an Edit Mode, Play Mode, integration, or deterministic data test for important behavior.
- Do not change packages, project settings, save schemas, or public APIs as incidental cleanup.
- Record the smallest verification command and evidence path in the story or build receipt.
