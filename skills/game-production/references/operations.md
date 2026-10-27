# Production operations

This reference is the Unity branch. For Unreal Engine operations, use [unreal.md](unreal.md) instead.

- `create-epics`: derive epics from approved systems and content, with outcomes and dependencies.
- `create-stories`: split one epic into small vertical slices with concrete player-facing criteria in player_acceptance or the linked story/specification Acceptance criteria section, plus actual evidence links. Both sources count when present; avoid duplicated criteria and keep routine notes outside that section.
- `estimate`: estimate uncertainty ranges and identify the assumptions that drive them.
- `sprint-plan`: select work that fits capacity, dependencies, gate needs, and risk reduction.
- `sprint-status`: report completed evidence, remaining work, blockers, and scope pressure.
- `milestone-review`: evaluate gate readiness, burn-up, risks, quality, and next decision.
- `risk-review`: maintain probability, impact, mitigation, owner, trigger, and expiry.
- `dependency-review`: identify cross-team and external dependencies with fallback plans.
- `content-lock`: freeze content deliberately, list exceptions, and protect localization/build reproducibility.
- `retrospective`: capture evidence-backed process changes with owners and due dates.
- `tech-debt`: rank debt by risk, cost, and release impact; schedule or explicitly accept it.

Requirements lifecycle uses the installed studio-operations contract: unchanged reapproval preserves progress, early-stage reopening archives the previous baseline until new slice approval, and damaged baselines use an explicitly approved backed-up recovery path. Do not ask for another scope approval for file mappings or completion links; refresh their affected evidence instead. Player-facing scope/acceptance changes still need approval.
