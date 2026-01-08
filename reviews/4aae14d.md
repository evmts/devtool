# Review: 4aae14d

**Commit:** 4aae14d899fe1d0b7ac56a1ba62953b6197bba99
**Message:** feat(worker-rpc): implement main worker entry with full gateway logic
**Date:** 2026-01-08 09:46:17 UTC

## Feedback

- `packages/worker-rpc/src/index.ts`: Batch/invalid requests now return `JSON_RPC_ERROR_CODES.PARSE_ERROR` with 400. JSON‑RPC expects `-32600 INVALID_REQUEST` for invalid/batch payloads and `-32700 PARSE_ERROR` only for invalid JSON. Consider mapping `batch`/`invalid` to `INVALID_REQUEST` to stay spec‑compliant.
- `reviews/9a8e1e3.md`: This commit appears to add an unrelated review artifact. If the repo policy is “only code changes in feature commits,” move this file to a separate docs/reviews commit or drop it from this change.
