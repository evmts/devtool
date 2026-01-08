# Review: 4f1f5bb

**Commit:** 4f1f5bb7717b8f830e8991a2303c69a34df4cf60
**Message:** feat(shared): add cache key generation utils
**Date:** 2026-01-08 09:05:32 UTC

## Feedback

- `hashParams` uses `JSON.stringify`, which is not a canonical representation for objects (key order can vary) and will throw on circular refs/BigInt; cache keys may be inconsistent or crash. Consider a stable stringifier and/or prevalidation.
- `parseCacheKey` splits on `:`, so methods containing `:` will break parsing. Use an escaping scheme or a length-prefixed/JSON-encoded segment for `method`.
