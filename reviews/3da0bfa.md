# Review: 3da0bfa

**Commit:** 3da0bfa6e7d92529c93cd329e5302e017c9bd24e
**Message:** feat(shared): add cache key generation utils
**Date:** 2026-01-08 09:07:15 UTC

## Feedback

- `packages/shared/src/utils/cache-keys.ts`: `stableStringify` ignores `toJSON` and non-plain objects (e.g., `Date`, `Map`, `Set`) and will serialize them as `{}` or lose semantic value; this can cause cache key collisions for these inputs. Consider either rejecting non-JSON-serializable values up front or honoring `toJSON` for objects that implement it.
