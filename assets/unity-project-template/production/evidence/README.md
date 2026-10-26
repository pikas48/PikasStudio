# Evidence receipts

Store test, build, capture, playtest, and review receipts here. Each receipt should identify:

- `id`
- `kind`
- `details.report` (typed JSON report), hashed artifacts and inputs
- source_hash, build_id, method and completed/draft status (Git is optional)
- `target`
- `result`
- `owner`
- `recorded_at`

Do not claim human playtest, target-device, GPU, signing, store, or live-service evidence without actually running it.

See docs/evidence-format.md. Register with tools/studio/studio.mjs receipt; never edit registered receipts. Documents alone cannot satisfy build/test/observation/performance criteria.
