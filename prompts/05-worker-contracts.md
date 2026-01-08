# 05 Worker Contracts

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
RPC gateway done. Need contract artifact fetching via whatsabi.

## Objective
Create /contracts/:chainId/:address worker for verified ABI/source with SWR caching (R2-backed) and scoped auth.

## Research Phase
1. Search: "whatsabi npm api usage"
2. Search: "etherscan api verified source code"
3. Review ARCHITECTURE.md section 7 for artifact shape
4. Plan: Cache TTL strategy (long-lived SWR) + R2 persistence

## Tasks
- [ ] Create src/index.ts - main worker entry
- [ ] Create src/whatsabi.ts - whatsabi integration
- [ ] Create src/cache.ts - R2-backed cache with stale-while-revalidate
- [ ] Create src/types.ts - ContractArtifact shape
- [ ] Create wrangler.toml with R2 binding
- [ ] Add unit tests for artifact parsing

## Files to Create
- `packages/worker-contracts/src/index.ts`
- `packages/worker-contracts/src/whatsabi.ts`
- `packages/worker-contracts/src/cache.ts`
- `packages/worker-contracts/wrangler.toml`
- `packages/worker-contracts/tsconfig.json`

## Test Cases
- [ ] Known verified contract returns ABI + source
- [ ] Unverified contract returns verified:false
- [ ] Cache hit skips whatsabi call
- [ ] Malformed address returns 400

## Verification
- [ ] Fetch USDC contract returns ABI
- [ ] Source code viewable
- [ ] Cache persists across requests

## Dependencies
- Requires: 03-infra-terraform
- Blocks: 09-app-shell, 14-app-debugger
