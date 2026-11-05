# Version 0.24.3 repair

Status: **verified; final 321/321 suite, 7/7 normal-PATH cases and two broad clean passes complete.** Earlier reports and 0.24.2 repairs are preserved.

## F01 — reject unextractable ZIP path hierarchies (P2)

Both delivery inspectors could accept an archive whose regular files matched the selected player while ignored directory entries required a file to also be a directory. For example, `Game.exe/child/` followed by `Game.exe` produced the expected file hash but actual Windows .NET extraction failed. Unity also accepted an exact `Game.exe/` / `Game.exe` collision; Unreal already rejected that exact duplicate. Entry order and letter case must not determine acceptance.

Each engine's independent inspector now tracks regular files, explicit directories and implicit parent directories using case-insensitive identity. A file cannot occupy a directory path, and no entry can have a regular file as a parent. Unity also uses the canonical directory name for duplicate checks and validates directory segments before ignoring them. Follow-up stress probes confirmed two related unextractable cases: directory entries with file data, and trailing-dot folder aliases such as `Game.exe./child/`. Both are now rejected explicitly. Normal nested files, leading-dot folders and empty directories remain supported.

Two permanent tests exercise the real delivery-proof consumers, not only the parsing helpers. They cover exact and descendant conflicts, nonempty directories, trailing-dot aliases, both entry orders and differing case; rejected proof does not change saved state. Normal leading-dot/empty-directory controls pass validation and actually extract with unchanged player hashes. The shared test-only helper handles generated disposable fixtures; neither runtime imports from the other engine.

The before-fix reproduction and corrected terminating-error extraction results are retained locally under `.cache/review-continuation-2026-11-03/archive-before-confirmed.log`. These are real file/compression operations on simulated player bytes, not an actual engine/game run.

## F02 — reject shared hardlinked delivery/installation files (P2)

Distinct physical folders do not establish file independence when Windows hardlinks make their contents refer to the same file. Unreal's Node inventory and its portable PowerShell walker allowed these files, including through both PowerShell 7 and 5.1. Unity's main payload inventory already rejected them, but the later delivery validator used separate walkers that omitted the check for current directory deliveries and existing installations.

Unreal's inventories now reject multiple-link regular files. Unity's later validators reuse its existing complete payload helper rather than maintaining separate walkers. Two new permanent tests cover hardlinks introduced after regular inspection, delivery and candidate/source paths, all three collector runtimes, no report creation on rejection, unchanged file-hash controls, restoration to ordinary copies and successful revalidation. The focused tests pass 2/2, including actual built-in Windows PowerShell 5.1. Unity's before/after consumer probe shows a regular-copy control still passes while both late hardlink cases now fail.

The Node before-fix result is in `hardlink-before.log`; both native results are in `hardlink-native-before.json`, under the local continuation audit cache. No real player or engine was used.

## Validation and compatibility

The expanded F01 and F02 focused groups each pass 2/2. Intermediate complete runs passed 319/319 before F02 and 321/321 before the final F01 expansion; they do not certify the last changed files. The expanded F01 test helper initially mishandled an empty byte array; that fixture issue was corrected before the passing focused result. Final verification passed 321/321 cases with zero skipped/cancelled, and 7/7 related cases passed on the normal Windows PATH. All 164 runtime files match the final tested hashes. Static/state/inventory/version/whitespace checks pass, and two subsequent broad reviews found no further confirmed material offline defect. See [the complete review](REVIEW-CYCLES-0.24.3.md) and [HARDENING-STATUS.md](HARDENING-STATUS.md). Version metadata, README, capability heading and generated inventory are updated together to 0.24.3.

Ordinary ZIP/directory deliveries are unchanged. Previously recorded archives with conflicting directory entries are unusable and now fail verification; preserve the original records, create a correct package and collect fresh matching proof. Do not silently relabel old evidence or retire it without the required approval. No state schema migration, engine integration, actual project testing or Git history change is part of this repair.

For hardlinked copies, make independent regular-file copies outside the candidate/delivery source and repeat inspection and affected checks. Do not alter the sealed original. Retained observations from unavailable external installations remain historical records; their old collector output does not prove the stricter isolation check happened. Current existing payloads are checked again before fresh certification. Honest observation and actual clean-Windows behavior still require rehearsal.
