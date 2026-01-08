# Review: deebbb7

**Commit:** deebbb79e2a081fb7489277ab18d5f2994bc8a09
**Message:** feat(shared): add cache key generation utils
**Date:** 2026-01-08 09:08:29 UTC

## Feedback

- `packages/shared/src/utils/cache-keys.ts`: `stableStringify` still treats `Map`/`Set`/typed arrays as plain objects, which serialize to `{}` or `{...}` without semantics, causing cache key collisions. Consider rejecting non-JSON-serializable types or adding explicit handling for these types (e.g., arrays of entries with stable ordering).
