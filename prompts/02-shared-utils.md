# 02 Shared Utils

## Status
- [x] Research & Planning
- [x] Implementation
- [x] Testing
- [x] Verification
- [x] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [x] None required for this phase

## Context
Types defined. Need utility functions for caching, auth, query building.

## Objective
Implement cache key generation (epoch-based), token mint/verify with TTL, and templated IndexSupply query builders (no raw SQL from client). IndexSupply API keys are passed in the URL; request bodies only include query/signatures/cursor.

## Research Phase
1. Search: "cloudflare workers jwt hmac auth"
2. Search: "indexsupply api query builder"
3. Review ARCHITECTURE.md section 6 for cache key format
4. Plan: HMAC vs JWT (HMAC simpler, sufficient for MVP)

## Tasks
- [x] Create utils/cache-keys.ts - deterministic key generation
- [x] Create utils/auth.ts - token mint/verify with HMAC + expiry helpers
- [x] Create utils/indexsupply.ts - templated query builders for blocks/txs/logs/userops
- [x] Create utils/hex.ts - hex encoding/decoding helpers
- [x] Create utils/address.ts - address validation, checksum
- [x] Add unit tests for each util

## Files Created
- `packages/shared/src/utils/cache-keys.ts`
- `packages/shared/src/utils/auth.ts`
- `packages/shared/src/utils/indexsupply.ts`
- `packages/shared/src/utils/hex.ts`
- `packages/shared/src/utils/address.ts`
- `packages/shared/src/utils/index.ts`
- `packages/shared/src/__tests__/cache-keys.test.ts`
- `packages/shared/src/__tests__/auth.test.ts`

## Test Cases
- [x] Cache key is deterministic for same inputs
- [x] Cache key changes when epoch changes
- [x] Token roundtrips: mint -> verify -> same payload
- [x] Expired token fails verification
- [x] IndexSupply queries are templated and escape params properly
- [x] Address checksum is correct

## Verification
- [x] `pnpm test` passes in shared package
- [x] Utils importable from other packages

## Notes
- IndexSupply request builder returns `{ query, signatures?, cursor? }` for POST bodies; API key stays in the URL

## Dependencies
- Requires: 01-shared-types
- Blocks: 03-infra-terraform, all workers

## Completed: 2026-01-08
