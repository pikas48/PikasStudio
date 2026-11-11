# 0.24.25 — real Unreal cook input tracking

The PikasStudioTest Unreal 5.8.4 rehearsal exposed a real packaging regression. Native Win64 Shipping cook/stage/archive completed with exit code 0 and matched its expected executable/library bytes, but the recorder rejected it because UAT created and rewrote `Build/Windows/FileOpenOrder/EditorOpenOrder.log`. A repeat native build confirmed that this generated log changes again; it is not stable authored game source.

Source capture now excludes only the two exact project-generated Windows cook-order `.log` paths (`EditorOpenOrder.log`, `CookerOpenOrder.log`). Managed packaging copies their actual post-run bytes into retained run artifacts. Other `Build/` files, manually supplied `.txt` order files, custom logs, content with similar names and payload inventories remain tracked. Link/hardlink checks still occur before a generated path is skipped. No state/evidence history or native failure is rewritten.

Added isolated regressions cover repeated generated-log rewrites, preservation of authored input tracking, unfiltered payload inventories, actual artifact retention and rejection of concurrent authored source changes. Real managed Shipping retries and their raw results remain in the separate rehearsal project. Passing fixture checks do not establish a native cook, player, performance or human pass.

The project-level rehearsal also scoped the existing Nwiro and unused GameplayStateTree references to Editor targets, preserving Editor availability. Those are choices for this actual Blueprint rehearsal, not universal plugin restrictions added to the reusable template.

Game project version is 0.1.0; reusable workflow version is 0.24.25. Unity support is unchanged. No installed engine/plugin, Windows security setting, source-control history or publication target was changed.

Validation on 2026-11-09: 116 Unreal facts/studio checks and the separate installer/version/hash check passed; release inventory and whitespace checks passed. The real UE 5.8.4 Shipping retry passed with stable source and retained order-log artifacts, followed by a fresh 2/2 native FunctionalTest pass. The local selected package was played by the owner and measured on the actual laptop. This establishes local slice evidence, not clean-Windows or final release readiness.
