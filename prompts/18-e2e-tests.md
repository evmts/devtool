# 18 E2E Tests

## Status
- [x] Research & Planning
- [x] Implementation
- [x] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [ ] `JSON_RPC_URL` exists in .dev.vars or environment
- [ ] `INDEX_SUPPLY_API_KEY` exists in .dev.vars or environment
- [ ] `CLOUDFLARE_API_KEY` exists in .dev.vars or environment
- [ ] Human input: Known test tx hashes on Base for determinism

If any unchecked, STOP and ask user to provide missing items.

## Context
All features implemented. Add comprehensive E2E tests.

## Objective
Playwright tests for core flows with deterministic fixtures.

## Research Phase
1. Search: "playwright cloudflare workers testing"
2. Search: "playwright fixtures deterministic data"
3. Review ARCHITECTURE.md section 12 for test cases
4. Plan: Fixed tx hashes for determinism

## Tasks
- [x] Setup Playwright config
- [x] Create fixtures/tx-hashes.ts - known txs
- [x] Create tests/explorer.spec.ts
- [x] Create tests/tx-detail.spec.ts
- [x] Create tests/debugger.spec.ts
- [x] Create tests/simulation.spec.ts
- [x] Create tests/offline.spec.ts
- [x] Create tests/userop.spec.ts

## Files to Create
- `packages/e2e/playwright.config.ts`
- `packages/e2e/fixtures/tx-hashes.ts`
- `packages/e2e/tests/explorer.spec.ts`
- `packages/e2e/tests/tx-detail.spec.ts`
- `packages/e2e/tests/debugger.spec.ts`
- `packages/e2e/tests/simulation.spec.ts`
- `packages/e2e/tests/offline.spec.ts`
- `packages/e2e/tests/userop.spec.ts`
- `packages/e2e/tests/accessibility.spec.ts`

## Test Cases
- [ ] search -> tx -> debugger -> jump to revert
- [ ] simulate -> result -> re-simulate
- [ ] offline mode: load, disconnect, revisit
- [ ] userop -> bundler tx -> debug
- [ ] "Latest" label matches processedHead

## Verification
- [ ] All tests pass on staging
- [ ] Tests deterministic (no flakes)
- [ ] Coverage of critical paths

## Dependencies
- Requires: 17-app-userop
- Blocks: 19-polish
