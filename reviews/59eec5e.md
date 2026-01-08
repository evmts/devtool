# Review: 59eec5e

**Commit:** 59eec5e8887139a4e46d8d1031595e19a95dc19f
**Message:** feat(worker-sync): add journal for write-set storage
**Date:** 2026-01-08 09:39:47 UTC

## Feedback

- `packages/worker-metrics/src/events.ts`: `parseAndValidate` only enforces `MAX_BODY_SIZE` when `Content-Length` is present; a client can omit it and send an oversized payload (the comment says oversized payloads are rejected). Consider reading `request.text()` to enforce length before JSON parse, or otherwise enforce a hard limit even without the header.
