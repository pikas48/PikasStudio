# Version 0.24.12 — repair batch O

Status: **verified: fresh complete 333/333 suite and 6/6 normal-PATH related cases passed.** Autonomous review/fix cycles continue; actual engine/project rehearsal remains deferred.

## O01 — directory delivery accepts filenames with different Windows meanings (P2)

Both independent Node payload walkers accepted trailing-dot/space files and folders. Disposable managed build → directory delivery probes reproduced acceptance in Unity and Unreal. Native Windows reads then resolved the dot/space filename variants to another file's bytes. A complete-looking inventory did not establish usable Windows file identity.

Both payload walkers now check every name before traversing or hashing, including empty directories. Unreal's managed package inventory applies the same guard while source/project inventories retain their existing grammar. The standalone Node and PowerShell collectors also reject these names before writing reports. Later candidate, directory-delivery and installation consumers use the stricter checks, including changes introduced after initial packaging.

## O02 — ignored ZIP directory names can make accepted archives unextractable (P2)

The earlier ZIP hierarchy fix rejected trailing dots but not trailing spaces or overlong directory components. Both inspectors accepted such entries while their regular-file inventory still matched; actual Windows .NET extraction failed. An expanded probe caught the overlong ignored directory after the first O guard implementation and before its length refinement. Other reserved/invalid-name controls extracted through modern .NET, so they are not described as universal extraction failures.

Directory and ZIP checks now share the same ordinary Windows component contract within each independent engine: no trailing dot/space, invalid/control characters, reserved device names (including documented superscript forms), or components over the portable 255 UTF-16-unit bound. Original names are rejected, never silently renamed. Valid leading-dot folders, internal spaces, ordinary Unicode and non-device prefixes remain supported. The naming exclusions follow [Microsoft's file naming rules](https://learn.microsoft.com/en-us/windows/win32/fileio/naming-a-file); the chosen portable bound follows the common component limit described in [Microsoft's path documentation](https://learn.microsoft.com/en-us/windows/win32/fileio/maximum-file-path-limitation). Total customer installation-path length remains a separate real-environment check.

## Coverage and validation

Two new grouped permanent cases exercise managed rejection, safe ordinary payloads, late candidate/installation changes, report preservation, Node/PowerShell 7/Windows PowerShell 5.1 collectors and valid restoration. Both existing F01 consumer regressions now cover trailing-space, device, invalid-character, superscript-device and overlong ignored directories in both archive entry orders, while retaining actual extraction of safe leading-dot/empty-directory controls.

The initial focused run passed both F01 cases but used an impossible ordinary-file creation for `Bad?.txt` in the new fixtures; that physical case was removed and raw ZIP coverage retained. A second run passed three cases; the Unity case expected a detailed validator error from an API that intentionally wraps it as a generic invalid-build error. Its assertion now checks the detailed receipt validator and the documented wrapper separately. The corrected Unity case passes; the other three focused cases already pass. Initial logs are retained. Full verification: **333/333 fresh cases passed**, zero failed/skipped/cancelled, with no earlier engine results reused. **6/6** related O/F01/F02 cases pass on normal Windows PATH (PowerShell 7.6.9), including portable built-in Windows PowerShell 5.1 checks. Main runtime is Node 24.22.2/PowerShell 7.6.5. All **165 runtime files** remained unchanged during testing and match final hashes. Static checks pass (322 files, 48 JavaScript, 26 PowerShell, 29 JSON/asmdef, 43 TOML, 13 YAML, 13 skills, 145 imports, 141 local links), along with seeded-state validator, inventory/version and whitespace checks. Exact evidence is sealed under `.cache/nonstop-review-2026-11-04/batch-O-0.24.12/`; continuation is in [HARDENING-STATUS.md](HARDENING-STATUS.md).

Final full suite: 333 cases (186 Unity, 98 Unreal workflow, 37 template/session/installer, 12 Unreal facts). The changed shared producers/consumers received a fresh complete run; earlier results were not reused for this batch. Previous verified N evidence remains sealed in `.cache/nonstop-review-2026-11-04/batch-N-0.24.11/`.

No game-state migration, prior-history rewrite, automatic retirement/approval, installation, actual engine/game/signer, publishing, spending, external message or Git history operation is included.
