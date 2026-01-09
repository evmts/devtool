# Review: a55b2fe

**Commit:** a55b2feb15a2fd92782e0175804134fbac68ff70
**Message:** feat(app): add simulation results page components
**Date:** 2026-01-09 03:09:59 UTC

## Feedback

- Potential divide-by-zero crash in gas percentage when `gasLimit` is 0; guard and return 0 (or hide the bar) in `packages/app/src/components/sim/StatusBanner.tsx`.
- Precision bug for large approvals: `formatAmount` coerces `bigint` to `Number`, which loses precision for values > 2^53; use a bigint-based formatter or decimal library in `packages/app/src/components/sim/ApprovalsList.tsx`.
