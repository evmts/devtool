# 11 App Explorer Pages

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [ ] `INDEX_SUPPLY_API_KEY` exists in .dev.vars or environment

If any unchecked, STOP and ask user to provide missing items.

## Context
App shell + SW ready. Build explorer pages.

## Objective
Dashboard, blocks list, block detail pages using "latest" = processedHead and SW-backed caching.

## Research Phase
1. Search: "solid.js virtual list large data"
2. Search: "tanstack table solid.js"
3. Review DESIGN.md sections 4.1-4.3 for page specs
4. Plan: Data fetching via SW -> workers (IndexSupply templated queries only)

## Tasks
- [ ] Create pages/app/index.astro (dashboard)
- [ ] Create pages/app/blocks/index.astro
- [ ] Create pages/app/block/[number].astro
- [ ] Create components/BlocksTable.tsx
- [ ] Create components/TxsTable.tsx
- [ ] Create lib/api.ts - fetch wrappers

## Files to Create
- `packages/app/src/pages/app/blocks/index.astro`
- `packages/app/src/pages/app/block/[number].astro`
- `packages/app/src/components/BlocksTable.tsx`
- `packages/app/src/components/TxsTable.tsx`
- `packages/app/src/components/BlockSummary.tsx`
- `packages/app/src/lib/api.ts`

## Test Cases
- [ ] Dashboard shows latest blocks/txs
- [ ] Blocks list paginates
- [ ] Block detail shows tx list
- [ ] Links navigate correctly

## Verification
- [ ] Real Base data displayed
- [ ] Performance acceptable with 100 txs
- [ ] Offline shows cached data
- [ ] "Latest" label reflects processedHead (not raw head)

## Dependencies
- Requires: 10-app-service-worker
- Blocks: 12-app-tx-detail
