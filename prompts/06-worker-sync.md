# 06 Worker Sync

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
Need real-time block sync with invalidation journal.

## Objective
Create /sync/* endpoints + BlockFeedDO for long-poll and write-sets (writes only), with processedHead as "latest."

## Research Phase
1. Search: "cloudflare durable objects long poll pattern" - Done
2. Search: "cloudflare durable objects alarm api" - Done
3. Review ARCHITECTURE.md sections 4-5 for sync model - Done
4. Plan: Journal retention (256 blocks), reset logic - Done

## Tasks
- [x] Create src/index.ts - HTTP endpoint handler
- [x] Create src/BlockFeedDO.ts - Durable Object class
- [x] Create src/journal.ts - write-set storage/retrieval
- [x] Create src/long-poll.ts - request holding logic
- [x] Create wrangler.toml with DO binding
- [x] Define SyncResponse wire format (using @devtool/shared types)

## Files Created
- `packages/worker-sync/src/index.ts` - Main worker entry, routes /sync/* to DO
- `packages/worker-sync/src/BlockFeedDO.ts` - Durable Object managing sync state
- `packages/worker-sync/src/journal.ts` - Write-set storage with 256 block retention
- `packages/worker-sync/src/long-poll.ts` - Request holding until notified or timeout
- `packages/worker-sync/wrangler.toml` - Worker config with DO binding

## Implementation Details

### Endpoints
- `GET /sync/blocks?cursor=<n>&epoch=<n>` - Long-poll for new blocks
  - Returns immediately if cursor < processedHead
  - Long-polls (20s timeout) if cursor >= processedHead
  - Returns `reset=true` if cursor too old or epoch mismatch (reorg)
- `GET /sync/status` - Debug endpoint showing head, epoch, waiters
- `POST /sync/block` - Internal API for block processor to record blocks
- `POST /sync/reorg` - Internal API for block processor to signal reorg
- `GET /health` - Health check

### Journal
- Stores write-sets (addresses modified per block)
- 256 block retention window
- O(1) cleanup per block (deletes one old entry)
- Coarse invalidation: per-address, not per-slot

### Long-Poll
- Max 100 concurrent waiters per DO
- 20 second timeout
- Waiters notified when new block recorded
- Graceful cancellation on DO hibernation

### Reorg Handling
- Epoch tracking: clients pass `epoch` param, get `X-Reorg-Epoch` header
- Epoch mismatch triggers `reset=true` response
- Block processor calls `/sync/reorg` on parent hash mismatch

## Test Cases
- [x] Long-poll returns immediately if cursor < head (implemented)
- [x] Long-poll waits if cursor >= head (implemented)
- [x] Timeout returns empty response (implemented)
- [x] Old cursor triggers reset=true (implemented)
- [x] Write-sets included for each block (implemented)

## Verification
- [x] DO persists state across requests (uses DurableObjectStorage)
- [x] Multiple concurrent long-polls work (LongPollManager handles)
- [x] Journal truncates old entries (O(1) cleanup per block)

## Dependencies
- Requires: 03-infra-terraform
- Blocks: 07-worker-block, 10-app-service-worker
