---
name: game-quality
description: Plan and execute game QA, automated tests, smoke and regression checks, playtests, defect triage, hardware matrices, save recovery, evidence review, and platform compliance. Use whenever quality or release confidence is the goal.
---

# Game Quality and Release Evidence

Turn risk into reproducible evidence and actionable decisions.

## Engine route

If there is only an idea and no engine project yet, use the user's explicitly chosen engine, or explain a recommended engine and ask for the choice. Use that engine's vision/design route to establish the smallest loop, then guide project creation through its foundation route. Do not default to Unity, invent installed versions, or require the beginner to choose unfamiliar architecture. Installing an engine, SDK or paid integration still needs approval.

Identify the engine from the actual project descriptor (`.uproject` for Unreal, or Unity's project folders/version file). For **Unreal Engine**, read [references/unreal.md](references/unreal.md), complete the selected operation there, and skip the Unity workflow and its operation references below. For **Unity**, continue below. Resolve an ambiguous project identity before engine changes.

## Unity workflow

1. Select `qa-plan`, `test-setup`, `test-helpers`, `smoke-check`, `regression-suite`, `soak-test`, `test-evidence-review`, `test-flakiness`, `bug-report`, `bug-triage`, `playtest-report`, `team-qa`, `hardware-matrix`, `save-recovery`, or `platform-compliance`.
2. Read [references/operations.md](references/operations.md).
3. State the build, source fingerprint, platform, test data, scenario, expected behavior, observed behavior, and evidence path.
4. Separate a failing test, a reproducible defect, a design issue, and a release blocker.
5. Maintain `production/defects.json`: every bug needs ID, severity, owner, summary, target, found_build_id, reproduction (ordered steps) and expected (the expected result). Capture the covered bug definitions before verification; a fix is not verified until fresh candidate evidence covers its ID and actual tested description/steps/result. Changing those needs a real recheck, not an edited old receipt; owner/notes/status changes alone do not. Run `defect-check`; blockers/critical bugs cannot be waived.
6. Maintain `production/test-coverage.json` with exact NUnit test names and feature/content/defect IDs. Run the helpers with this map; link generated coverage receipts into traceability and content records. Repeat failed checks and list resolved receipt IDs in `supersedes`; an old pass never erases a newer failure. Read the installed `docs/evidence-format.md` before constructing reports.
7. Capture the actual applicable requirements snapshot before tests, measurements and player observations; retain it as both hashed input and artifact, with the build/source/target and real run times. Covered content mappings/hashes matter even when scope and IDs stay unchanged. Read the installed evidence contract; never make a post-run stamp to relabel old evidence. For release, collect an actual human launch-to-ending-to-exit playthrough with clarity, enjoyment and completeness feedback; fix/recheck blockers and record minor follow-ups. Never fill the user's answers from automated tests.

Static code inspection is not proof of gameplay, GPU, performance, signing, or human playtest completion.

Before beta, maintain the actual minimum/recommended Windows profiles in production/hardware-matrix.json. Fresh hardware_results must independently cover every selected PC configuration with matching actual settings, scenarios and hashed logs. Fresh language_results must cover every selected language's player flows and text/fonts. Capture these definitions before the run and follow the installed evidence contract; notes/order do not invalidate proof, but meaningful changes do. One actual PC may cover both roles when appropriate; unavailable hardware needs an honest support/risk decision, not a fabricated pass. Codex maintains the records.

Final save/update, networking, localization, monetization and rollback behavior must be exercised in the actual built player, not just Editor Play Mode. Signature verification is a separate read-only Windows tool check with hashed, candidate-bound signature reports; it is not a player journey. The final asset audit also needs the ownership snapshot described in the installed evidence contract.

For selected saving, keep the save contract consistent with the profile and capture its actual version, backup/migration/recovery policies and fixture file hashes before affected player checks. Changes need real rechecks, not another approval for routine technical bookkeeping. Major-bug exceptions retain the exact accepted definition; explain meaningful changes and obtain renewed approval rather than reusing an exception by ID. Ordinary owner/notes changes do not change that risk.

When Unity MCP is unavailable, use the project helpers under `tools/unity/` for project validation, batch tests, and evidence receipt scaffolding. Record the result under `production/evidence/` and link it from `production/studio-state.json` when it supports a gate.
