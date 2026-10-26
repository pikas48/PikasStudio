# Production standard

Treat production/studio-state.json as the small control-plane record. Use immutable evidence receipts, atomic writes, and explicit user approvals for stage transitions. Do not put credentials, private data, or unverified claims in production records.

## Detailed guidance

Applies to `production/**`, `docs/**`, and release records.

- Keep evidence receipts linked to real files, captures, logs, builds, or playtest records.
- Every evidence record must include an identifier, target, result, owner, timestamp, and source fingerprint/build identity.
- Do not mark a gate passed because a document exists; verify the underlying evidence.
- Stage changes and scope changes require explicit user approval and a decision record.
- Never store credentials, tokens, private user data, or unreviewed external URLs in production state.
