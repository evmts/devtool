# Review: 9a17eec

**Commit:** 9a17eec33826ebe21faa15e2b69377dfb0f9cda2
**Message:** feat(app): add simulation artifact store
**Date:** 2026-01-08 10:44:07 UTC

## Feedback

Big issue: stored data using the old `{ __bigint: "…" }` marker will no longer deserialize. If users already have items in IndexedDB, `deserializeValue` will leave those objects as-is, breaking bigint expectations. Please add backward-compatible handling (accept both markers or migrate on read) in `packages/app/src/lib/sim-store.ts` when deserializing.
