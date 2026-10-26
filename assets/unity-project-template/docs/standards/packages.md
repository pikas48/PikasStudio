# Package standard

Record Unity version and package manifest before selecting packages. Add only packages justified by the configured profile and verify the exact Editor/package APIs. For Test Framework, verify the package version and `testables` manifest entry before enabling the test asmdef. Never copy a package lock or machine-local cache from another project.

## Detailed guidance

Applies to `Packages/**` and `ProjectSettings/**`.

- Inspect the current Unity editor version and package lock before changing dependencies.
- Record the reason, owner, version, and rollback path for package changes.
- Do not add credentials, local machine paths, or generated cache data.
- Verify a clean project import and the relevant test/build target after changes.
- Treat render pipeline, input, serialization, scripting backend, and build settings as release-impacting decisions.

For loaded-package ownership discovery, use the synchronous Editor export described in docs/evidence-format.md. Built-in packages and external local packages may not live in Library/PackageCache. Retain bounded metadata copies and actual source/name/version/commit facts; refresh on relocation/manifest/lock/Editor changes. Absolute resolved locations belong only in run evidence, not portable presets. Discovery never edits caches, installs packages or grants rights; do not use false non-shipping exclusions when a runtime package's metadata is missing.

Source freshness also covers actual mutable external package contents through portable logical paths; metadata alone is not a record of the code/assets built. Reject unresolved/linked external source rather than certifying it. Preserve ownership on unchanged rediscovery; invalidate only actual identity/metadata/license changes or damaged proof, not a different export run name.

The same rule applies to project-local packages outside Assets/Packages/ProjectSettings, including ThirdParty folders and actual resolved local-tarball cache contents. Do not equate inside the project with already scanned. Known package paths in actual build/plugin dependencies contradict non-shipping exclusions; retain rights instead. Windows plugin platform/constraint facts come from the Editor helper, not folder names. Never edit caches while collecting them.
