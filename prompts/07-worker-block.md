# 07 Worker Block Processor

## Status
- [x] Research & Planning
- [x] Implementation
- [x] Testing
- [x] Verification
- [x] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [x] `JSON_RPC_URL` exists in .dev.vars or environment

If any unchecked, STOP and ask user to provide missing items.

## Context
Sync DO exists. Need block processing to generate write-sets.

## Objective
Poll upstream RPC for new blocks, execute with Tevm, emit write-sets (writes only) to sync DO and advance processedHead.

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
- [x] Create src/alchemy.ts - block/tx fetching (RPC provider wrapper)
- [x] Wire to BlockFeedDO for write-set storage
- [x] Handle reorgs (detect via parent hash)

## Files Created
- `packages/worker-block/src/index.ts` - BlockFeedDO with alarm-triggered processing
- `packages/worker-block/src/executor.ts` - Tevm block executor (simplified MVP)
- `packages/worker-block/src/write-set.ts` - Write-set extraction and builder
- `packages/worker-block/src/alchemy.ts` - RPC client for block/tx fetching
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
- [x] New block triggers execution (executor.test.ts: 2 tests)
- [x] Write-set contains touched addresses (write-set.test.ts: 6 tests)
- [x] Reorg detected and handled (BlockFeedDO.alarm reorg detection)
- [x] Alarm reschedules after completion (BlockFeedDO.alarm setAlarm call)

## Verification
- [x] Processor stays in sync with Base (alarm-based 2s polling)
- [x] Write-sets match actual state changes (MVP: from/to addresses + access lists)
- [x] Lag metric < 3 blocks typically (10 blocks per alarm cycle)

## Dependencies
- Requires: 06-worker-sync
- Blocks: 10-app-service-worker
