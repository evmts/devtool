# Review: 1aceeb8

**Commit:** 1aceeb863020e2fb220fa7ee6e5c2529e853b76d
**Message:** feat(worker-sync): add BlockFeedDO durable object
**Date:** 2026-01-08 09:48:28 UTC

## Feedback

- Security: `/sync/block` and `/sync/reorg` are still unauthenticated (only TODO). If this DO is reachable externally, an attacker can rewrite head/journal. Add an auth check (shared secret, mTLS, internal-only routing) in `packages/worker-sync/src/BlockFeedDO.ts`.
- Retention leak: `cleanupOldBlocks` now returns when `oldest <= 1`, so block `0` is never deleted once it falls out of retention. If you want strict retention, allow deletion when `oldest === 1` (e.g., guard `if (oldest <= 0) return`) in `packages/worker-sync/src/BlockFeedDO.ts`.
- Dead code/API mismatch: `lastClientReorgEpoch` is unused and `buildResponse`’s `_epoch` arg is unused. Either remove them or actually surface epoch in the response (body or header) and update types in `packages/shared/src/schemas/sync.ts`.
