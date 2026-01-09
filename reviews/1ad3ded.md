# Review: 1ad3ded

**Commit:** 1ad3ded826f768be4fd3eca70f0e297829b2fb26
**Message:** ✨ feat(app): add cursor-based pagination for blocks list
**Date:** 2026-01-09 01:18:40 UTC

## Feedback

`packages/app/src/lib/api.ts`: `fetchBlocks` still declares `Promise<ApiResponse<Block[]>>` but now returns `{ blocks, next, prev }`. This is a type mismatch and will break callers expecting `Block[]`. Update the return type (and any shared types) to something like `ApiResponse<{ blocks: Block[]; next?: string; prev?: string }>` and adjust any downstream typing accordingly.
