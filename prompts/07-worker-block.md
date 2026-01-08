# 07 Worker Block Processor

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [ ] `ALCHEMY_API_KEY` exists in .dev.vars or environment

If any unchecked, STOP and ask user to provide missing items.

## Context
Sync DO exists. Need block processing to generate write-sets.

## Objective
Poll Alchemy for new blocks, execute with Tevm, emit write-sets (writes only) to sync DO and advance processedHead.

## Research Phase
1. Fetch: tevm.sh/llms.txt for execution API
2. Search: "tevm cloudflare workers execution"
3. Search: "cloudflare durable objects alarm scheduling"
4. Review ARCHITECTURE.md section 5 for processor logic
5. Plan: Instrumentation for SSTORE/balance writes

## Tasks
- [ ] Create src/index.ts - alarm-triggered processor
- [ ] Create src/executor.ts - Tevm block execution
- [ ] Create src/write-set.ts - extract written addresses (SSTORE/code/balance only)
- [ ] Create src/alchemy.ts - block/tx fetching
- [ ] Wire to BlockFeedDO for write-set storage
- [ ] Handle reorgs (detect via parent hash)

## Files to Create
- `packages/worker-block/src/index.ts`
- `packages/worker-block/src/executor.ts`
- `packages/worker-block/src/write-set.ts`
- `packages/worker-block/src/alchemy.ts`
- `packages/worker-block/wrangler.toml`
- `packages/worker-block/tsconfig.json`

## Test Cases
- [ ] New block triggers execution
- [ ] Write-set contains touched addresses
- [ ] Reorg detected and handled
- [ ] Alarm reschedules after completion

## Verification
- [ ] Processor stays in sync with Base
- [ ] Write-sets match actual state changes
- [ ] Lag metric < 3 blocks typically

## Dependencies
- Requires: 06-worker-sync
- Blocks: 10-app-service-worker
