# Review: cebb697

**Commit:** cebb6977fb04a7f69239e57fe724ef58f07e2db5
**Message:** 🐛 fix(app): fix tsconfig path and use mock data for txs API
**Date:** 2026-01-09 04:30:05 UTC

## Feedback

The txs API now always returns mock data, even when `JSON_RPC_URL` is configured. This is a behavior regression versus the commit message (“when no RPC URL configured”). You removed all RPC logic and the env check, so production will never hit real data. Restore the RPC path when `JSON_RPC_URL` is present and only fall back to `getMockTxs` when it’s missing (or behind a dev flag). File: `packages/app/src/pages/api/data/txs.ts`.
