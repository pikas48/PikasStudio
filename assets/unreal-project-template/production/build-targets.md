# Approved build targets

Record the targets the user has approved. Do not change platform, engine, configuration, or release channel silently.

| Platform | Unreal target / configuration | Actual engine version | Required SDKs / plugins | Build / package method | Verification | Status |
|---|---|---|---|---|---|---|
| Windows 64-bit — iteration/QA | Actual supported Game/Editor target and Development or other test configuration | Confirm from installed Editor | Confirm from project | Record the actual Editor/UBT/UAT method | Compilation/automation results identify their actual target, configuration, and source; they do not certify the Shipping player | proposed |
| Windows 64-bit — final delivery | Actual Game target / **Shipping** | Confirm from installed Editor | Confirm from project | Record the effective cook/stage/package configuration and a fresh final output | Required for release-candidate and shipment readiness; verify final package, clean-Windows prerequisites, installed files, and player journey | required; unverified |

Follow the final Windows release checks in `docs/unreal-engine.md`. Development, Debug, DebugGame, Test, and Editor builds cannot substitute for the final Shipping package. A development preview is not a shipment-ready release.

## Project-specific build notes

- `.uproject` path:
- Target names:
- Build configuration:
- Packaging/cook settings:
- Output location:
- Final package identity/file inventory:
- Runtime prerequisites and per-channel delivery method (separate from build SDKs):
- Clean-Windows prerequisite/first-launch evidence:
- Known limitations:
