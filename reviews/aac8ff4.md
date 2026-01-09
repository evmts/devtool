# Review: aac8ff4

**Commit:** aac8ff4507b8ea69a77bd1b6c2c5502acdccf599
**Message:** 🐛 fix(api): use mock data for blocks endpoint
**Date:** 2026-01-09 04:14:58 UTC

## Feedback

- `cursor` is no longer validated; `parseInt(cursor)` can yield `NaN` (e.g., empty string, non-numeric, hex), which then produces `NaN` block numbers, hashes like `0xNaN...`, and `next/prev` of `"NaN"`. Add numeric validation (and an explicit radix) or fall back to baseNum on parse failure in `packages/app/src/pages/api/data/blocks.ts`.
- Pagination math is inconsistent for `direction="prev"`: you increment blocks, but `next` is always `lastNum - 1`, which for `prev` yields `baseNum+8` and doesn’t align with the returned range. Compute `next/prev` based on direction so cursors actually move through the list.
