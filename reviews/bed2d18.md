# Review: bed2d18

**Commit:** bed2d189f1c01819f651eda6227bb2629c96f9ec
**Message:** ✨ feat(app): add transactions list API endpoint
**Date:** 2026-01-09 01:28:46 UTC

## Feedback

- Bug: `BigInt(10 ** 17)` loses precision because `10 ** 17` is a JS Number > 2^53; use `10n ** 17n` or `BigInt("100000000000000000")` in `packages/app/src/pages/api/data/txs.ts`.
- Validation: `limit`/`block` are not validated or bounded; `parseInt` can yield `NaN` or huge values leading to empty results or heavy loops. Clamp to a sane max and reject invalid/negative values (ideally via shared Zod schema).
- API consistency: response fields aren’t using shared branded types or schemas from `@devtool/shared`, which breaks the “use branded types/Zod runtime validation” pattern; add a typed schema or adapter for this endpoint.
