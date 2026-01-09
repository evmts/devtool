# Review: ed0fa2d

**Commit:** ed0fa2de82544d779603938705f5fa9e4bb39e19
**Message:** ✨ feat(app): add single transaction API endpoint
**Date:** 2026-01-09 01:27:48 UTC

## Feedback

Issues found:

- `packages/app/src/pages/api/data/tx.ts`: `BigInt(10 ** 17)` is created from an unsafe Number (`1e17` > 2^53), so the value can be imprecise. Use BigInt math directly: `10n ** 17n` (and keep all operands BigInt).
- `packages/app/src/pages/api/data/tx.ts`: Response shape is an array with a single tx object (`return [{...}]`). The endpoint description says “returns tx details” and likely expects a single object; returning a list will break consumers.
- `packages/app/src/pages/api/data/tx.ts`: Dev/mock detection is based on `DB` binding presence; a missing binding in prod would silently serve mock data. Gate mock data by an explicit dev flag or return 500 when DB is required.
