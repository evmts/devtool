# Review: 6bfcb15

**Commit:** 6bfcb15e7f8f34a1f68170fe6800fbdfdb1ed8aa
**Message:** fix(app): blocks page - wire up page size selection
**Date:** 2026-01-08 11:03:45 UTC

## Feedback

- `BlocksPageContent.tsx`: page size changes during an in-flight fetch can be dropped. The effect reruns, but `load()` bails on `inFlight` and doesn’t schedule a retry, so the new `pageSize()` may never fetch. Consider aborting the previous request or queueing a reload after `inFlight` clears.  
- `BlocksPageContent.tsx`: when a previous error exists, a new load doesn’t clear it before the fetch. If `loading()` is true and `error()` is still set, both rows render and the error persists until success. Clear `error` at the start of `load()` or gate the error row with `!loading()`.
