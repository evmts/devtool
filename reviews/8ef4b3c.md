# Review: 8ef4b3c

**Commit:** 8ef4b3c7f4532c450da23811c319b53c848d42db
**Message:** feat(worker-sync): add journal for write-set storage
**Date:** 2026-01-08 09:38:32 UTC

## Feedback

Off‑by‑one in retention window: `truncate` keeps `head - JOURNAL_RETENTION` through `head` (257 blocks), and `isWithinRetention`/`oldestRetainedBlock` use the same boundary. If you intend exactly 256 blocks including `head`, use `head - JOURNAL_RETENTION + 1` as the oldest retained block and delete entries `< head - JOURNAL_RETENTION + 1`. Adjust `isWithinRetention`/`oldestRetainedBlock` accordingly in `packages/worker-sync/src/journal.ts`.
