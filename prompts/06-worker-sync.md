# 06 Worker Sync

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
Need real-time block sync with invalidation journal.

## Objective
Create /sync/* endpoints + BlockFeedDO for long-poll and write-sets (writes only), with processedHead as "latest."

## Research Phase
1. Search: "cloudflare durable objects long poll pattern"
2. Search: "cloudflare durable objects alarm api"
3. Review ARCHITECTURE.md sections 4-5 for sync model
4. Plan: Journal retention (256 blocks), reset logic

## Tasks
- [ ] Create src/index.ts - HTTP endpoint handler
- [ ] Create src/BlockFeedDO.ts - Durable Object class
- [ ] Create src/journal.ts - write-set storage/retrieval
- [ ] Create src/long-poll.ts - request holding logic
- [ ] Create wrangler.toml with DO binding
- [ ] Define SyncResponse wire format

## Files to Create
- `packages/worker-sync/src/index.ts`
- `packages/worker-sync/src/BlockFeedDO.ts`
- `packages/worker-sync/src/journal.ts`
- `packages/worker-sync/src/long-poll.ts`
- `packages/worker-sync/wrangler.toml`
- `packages/worker-sync/tsconfig.json`

## Test Cases
- [ ] Long-poll returns immediately if cursor < head
- [ ] Long-poll waits if cursor >= head
- [ ] Timeout returns empty response
- [ ] Old cursor triggers reset=true
- [ ] Write-sets included for each block

## Verification
- [ ] DO persists state across requests
- [ ] Multiple concurrent long-polls work
- [ ] Journal truncates old entries

## Dependencies
- Requires: 03-infra-terraform
- Blocks: 07-worker-block, 10-app-service-worker
