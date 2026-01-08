# 07 Worker Block Processor

## Status
- [x] Research & Planning
- [x] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [x] `ALCHEMY_API_KEY` exists in .dev.vars or environment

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
- [x] Create src/index.ts - alarm-triggered processor
- [x] Create src/executor.ts - Tevm block execution
- [x] Create src/write-set.ts - extract written addresses (SSTORE/code/balance only)
- [x] Create src/alchemy.ts - block/tx fetching
- [x] Wire to BlockFeedDO for write-set storage
- [x] Handle reorgs (detect via parent hash)

## Files Created
- `packages/worker-block/src/index.ts` - BlockFeedDO with alarm-triggered processing
- `packages/worker-block/src/executor.ts` - Tevm block executor (simplified MVP)
- `packages/worker-block/src/write-set.ts` - Write-set extraction and builder
- `packages/worker-block/src/alchemy.ts` - Alchemy RPC client for block/tx fetching
- `packages/worker-block/wrangler.toml` - Worker config with DO binding
- `packages/worker-block/tsconfig.json` - TypeScript config (existed)

## Implementation Notes

### BlockFeedDO
- Implements alarm-based polling every 2 seconds
- Processes up to 10 blocks per alarm cycle
- Stores block summaries and write-sets in DO storage
- Maintains journal retention window of 256 blocks
- Persisted "running" flag for reliable stop behavior

### Reorg Detection
- Compares parent hash of new block with stored last block hash
- On reorg: increments reorgEpoch, rolls back processedHead, clears lastBlockHash
- MVP approach: simple rollback to block before reorg

### Write-Set Extraction (MVP)
- Tracks from/to addresses from transactions
- Tracks access list entries (EIP-2930)
- Full Tevm state diff tracking deferred (requires tevm dependency)

### API Endpoints
- `GET /feed/status` - Get processor status
- `GET /feed/start` - Start processing
- `GET /feed/stop` - Stop processing
- `GET /feed/head` - Get current processed head
- `GET /feed/blocks?cursor=N` - Get blocks since cursor
- `GET /health` - Health check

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
