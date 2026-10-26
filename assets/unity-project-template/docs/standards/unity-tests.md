# Unity test standard

Edit Mode tests cover pure rules and data. Play Mode tests cover scene wiring and player journeys. A completed receipt must contain fresh NUnit output, test counts, target, and source hashes; an exit code alone is never evidence. Keep human playtest observations in a separate report.

## Detailed guidance

Applies to `Assets/Tests/**`, `Tests/**`, and test helpers.

- Keep fixtures deterministic and make failures reproduce without a live service.
- Name tests after observable behavior and include the target platform or mode when relevant.
- Never weaken an assertion to hide flakiness; isolate the nondeterministic dependency instead.
- Preserve the source fingerprint, Unity version, test platform, result file, and logs for release evidence.
- Treat smoke, regression, soak, performance, and playtest evidence as different kinds of proof.
