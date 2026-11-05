# Version 0.24.17 — repair batch T

Status: **verified: complete fresh 339/339 cases and 7/7 normal Windows PATH cases passed.** Autonomous review/fix cycles continue; actual engine/project rehearsal remains deferred.

## T01 — DLL images accepted as player executables (P2)

The x64 PE structural screen accepted both program and DLL images. Unity used that general check on the main player, while Unreal used it on every runtime product without distinguishing its declared role. Disposable before-fix consumer probes showed Unity registering, validating and selecting a DLL-marked main `.exe`; a simulated managed Unreal Shipping package likewise passed with DLL-marked executable products and could become the candidate.

Windows uses the PE Characteristics DLL flag (`0x2000`) to distinguish library images, which cannot run directly. This is independent of an `.exe` filename. The distinction is specified in [Microsoft's PE format documentation](https://learn.microsoft.com/en-us/windows/win32/debug/pe-format). These probes use synthetic file shapes and do not claim a game was launched.

Both independent structural helpers now accept an explicit executable-role option. Unity applies it to the main build output; Unreal applies it to UBT products declared `Executable`. General runtime/library checks still allow DLL images, including actual `DynamicLibrary` products. No engine/package version, state/receipt schema, signing format or selected platform changes. The guard is a bounded structural check, not a complete Windows loader or proof that a game works.

One permanent case per engine verifies the actual consumer. Unity rejects new invalid builds without registering progress, permits a valid executable with a DLL companion and diagnoses an intact older invalid receipt in both historical/fresh validation without editing it. Unreal preserves the invalid managed package as a failure, refuses its candidate selection, accepts a matching valid retry that explicitly resolves the failure, retains the original failed receipt, and distinguishes a legitimate library product from the same image mislabeled as executable.

## Validation and review scope

Before-fix consumer probes: **2/2 passed**, each confirming the defect. Focused permanent regressions: **2/2 passed**. The first focused Unreal fixture used a Windows short-path alias in a direct helper call that normally receives physical roots; the library control was corrected to use actual physical project/engine/file paths. The original failed fixture log is retained. No further runtime change was needed for that fixture issue.

The complete **339/339 suite ran freshly**: 188 Unity, 100 Unreal workflow, 39 template/session/installer and 12 Unreal facts, with no reused cases. **7/7 normal Windows PATH** related cases pass. Zero failed/skipped/cancelled; all **165 runtime files** stayed unchanged through final verification and match tested hashes. Static checks pass (327 repository files, 48 JavaScript, 26 PowerShell, 29 JSON/asmdef, 43 TOML, 13 YAML, 13 skills, 145 imports, 161 local links), with no limited-secret-pattern matches. Seeded-state validator, release inventory/version and whitespace checks pass. Main Node 24.22.2/PowerShell 7.6.5; normal PowerShell 7.6.9. Exact evidence is sealed in `.cache/nonstop-review-2026-11-04/batch-T-0.24.17/`; continuation is in [HARDENING-STATUS.md](HARDENING-STATUS.md). Prior reports and sealed evidence remain unchanged. No actual engine/game/signer, actual-project installation, software installation, publication, spending, external message or Git history action is included.
