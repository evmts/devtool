# Review: 0b0cb6c

**Commit:** 0b0cb6cf6b5cbac846bbacb2f54e1462a99c6afb
**Message:** feat(api): replace mock data with real RPC calls for tx/txs/block endpoints
**Date:** 2026-01-09 04:23:26 UTC

## Feedback

- `packages/app/src/pages/api/data/txs.ts`: `tx_idx` is derived from the loop index, not `tx.transactionIndex`. If a node returns transactions out of order (or if future changes filter txs), this will be incorrect. Parse and use `tx.transactionIndex` when present.
- `packages/app/src/pages/api/data/txs.ts`: `rpcCall` errors for `eth_getBlockByNumber` are silently treated as “no transactions” and still return 200. For a requested `block` param, this should surface as 502 (RPC failure) or 404 (block not found) to avoid masking outages.
