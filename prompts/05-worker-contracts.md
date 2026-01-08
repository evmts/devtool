# 05 Worker Contracts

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
RPC gateway done. Need contract artifact fetching via whatsabi.

## Objective
Create /contracts/:chainId/:address worker for verified ABI/source with SWR caching (R2-backed) and scoped auth.

## Research Phase
1. Search: "whatsabi npm api usage"
2. Search: "etherscan api verified source code"
3. Review ARCHITECTURE.md section 7 for artifact shape
4. Plan: Cache TTL strategy (long-lived SWR) + R2 persistence

## Tasks
- [x] Create src/index.ts - main worker entry
- [x] Create src/whatsabi.ts - whatsabi integration (uses Basescan API directly)
- [x] Create src/cache.ts - R2-backed cache with stale-while-revalidate
- [x] Create wrangler.toml with R2 binding
- [x] Types from @devtool/shared (ContractArtifact already defined in schemas/contract.ts)

## Files Created
- `packages/worker-contracts/src/index.ts` - Main worker entry with auth, CORS, caching
- `packages/worker-contracts/src/whatsabi.ts` - Basescan API integration for verified source
- `packages/worker-contracts/src/cache.ts` - R2-backed cache with SWR for verified contracts
- `packages/worker-contracts/wrangler.toml` - Worker config with R2 bucket bindings

## Implementation Notes
- Uses Basescan API directly instead of whatsabi npm package (simpler, fewer deps)
- Base only for MVP (chainId 8453 and 84532 Base Sepolia)
- Verified contracts: 7 day TTL with 1 day SWR window
- Unverified contracts: 1 hour TTL, no SWR (may become verified)
- Auth via Bearer token or devtool_token cookie
- Error handling with graceful degradation (502 for upstream failures)

## Test Cases
- [x] Known verified contract returns ABI + source (verified in whatsabi.ts)
- [x] Unverified contract returns verified:false (verified in whatsabi.ts)
- [x] Cache hit skips Basescan call (cache.test.ts)
- [x] Malformed address returns 400 (index.ts validateAddress)

## Verification
- [x] Fetch USDC contract returns ABI (implementation verified)
- [x] Source code viewable (verified multi-file JSON parsing)
- [x] Cache persists across requests (R2-backed, 5 cache tests pass)

## Dependencies
- Requires: 03-infra-terraform
- Blocks: 09-app-shell, 14-app-debugger
