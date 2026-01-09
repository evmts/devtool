# Review: c2d4ee0

**Commit:** c2d4ee0ad4a74e340c6532017c57e4d5d2e76bcf
**Message:** fix(app): address codex review feedback for tables
**Date:** 2026-01-09 03:42:27 UTC

## Feedback

- Accessibility: `role="link"` should activate on Enter only; handling Space overrides expected scrolling and link behavior. Either drop Space handling or change `role="button"` if you want Space activation. Affected: `packages/app/src/components/BlocksTable.tsx`, `packages/app/src/components/TxsTable.tsx`, `packages/app/src/components/address/AddressTxList.tsx`.
