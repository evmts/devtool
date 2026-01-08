# 02 Shared Utils

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [x] None required for this phase

## Context
Types defined. Need utility functions for caching, auth, query building.

## Objective
Implement cache key generation (epoch-based), token mint/verify with TTL, and templated IndexSupply query builders (no raw SQL from client).

## Research Phase
1. Search: "cloudflare workers jwt hmac auth"
2. Search: "indexsupply api query builder"
3. Review ARCHITECTURE.md section 6 for cache key format
4. Plan: HMAC vs JWT (HMAC simpler, sufficient for MVP)

## Tasks
- [ ] Create utils/cache-keys.ts - deterministic key generation
- [ ] Create utils/auth.ts - token mint/verify with HMAC + expiry helpers
- [ ] Create utils/indexsupply.ts - templated query builders for blocks/txs/logs/userops
- [ ] Create utils/hex.ts - hex encoding/decoding helpers
- [ ] Create utils/address.ts - address validation, checksum
- [ ] Add unit tests for each util

## Files to Create
- `packages/shared/src/utils/cache-keys.ts`
- `packages/shared/src/utils/auth.ts`
- `packages/shared/src/utils/indexsupply.ts`
- `packages/shared/src/utils/hex.ts`
- `packages/shared/src/utils/address.ts`
- `packages/shared/src/utils/index.ts`
- `packages/shared/src/__tests__/cache-keys.test.ts`
- `packages/shared/src/__tests__/auth.test.ts`

## Test Cases
- [ ] Cache key is deterministic for same inputs
- [ ] Cache key changes when epoch changes
- [ ] Token roundtrips: mint -> verify -> same payload
- [ ] Expired token fails verification
- [ ] IndexSupply queries are templated and escape params properly
- [ ] Address checksum is correct

## Verification
- [ ] `pnpm test` passes in shared package
- [ ] Utils importable from other packages

## Dependencies
- Requires: 01-shared-types
- Blocks: 03-infra-terraform, all workers
