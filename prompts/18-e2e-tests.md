# 18 E2E Tests

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [ ] `ALCHEMY_API_KEY` exists in .dev.vars or environment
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
- [ ] Setup Playwright config
- [ ] Create fixtures/tx-hashes.ts - known txs
- [ ] Create tests/explorer.spec.ts
- [ ] Create tests/tx-detail.spec.ts
- [ ] Create tests/debugger.spec.ts
- [ ] Create tests/simulation.spec.ts
- [ ] Create tests/offline.spec.ts
- [ ] Create tests/userop.spec.ts

## Files to Create
- `packages/e2e/playwright.config.ts`
- `packages/e2e/fixtures/tx-hashes.ts`
- `packages/e2e/tests/explorer.spec.ts`
- `packages/e2e/tests/tx-detail.spec.ts`
- `packages/e2e/tests/debugger.spec.ts`
- `packages/e2e/tests/simulation.spec.ts`
- `packages/e2e/tests/offline.spec.ts`
- `packages/e2e/tests/userop.spec.ts`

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
