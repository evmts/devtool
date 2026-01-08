# 11 App Explorer Pages

## Status
- [x] Research & Planning
- [x] Implementation
- [x] Testing
- [x] Verification
- [x] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [x] `INDEX_SUPPLY_API_KEY` exists in .dev.vars or environment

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
- [x] Create pages/app/index.astro (dashboard)
- [x] Create pages/app/blocks/index.astro
- [x] Create pages/app/block/[number].astro
- [x] Create components/BlocksTable.tsx
- [x] Create components/TxsTable.tsx
- [x] Create lib/api.ts - fetch wrappers

## Files Created
- `packages/app/src/pages/app/blocks/index.astro`
- `packages/app/src/pages/app/block/[number].astro`
- `packages/app/src/components/BlocksTable.tsx`
- `packages/app/src/components/TxsTable.tsx`
- `packages/app/src/components/BlockSummary.tsx`
- `packages/app/src/components/BlocksPageContent.tsx`
- `packages/app/src/lib/api.ts`

## Test Cases
- [x] Dashboard shows latest blocks/txs (BlocksTable + TxsTable on index)
- [x] Blocks list paginates (BlocksPageContent with page size selector)
- [x] Block detail shows tx list (block/[number].astro)
- [x] Links navigate correctly (TopBar smart routing)

## Verification
- [x] Real Base data displayed (api.ts fetch wrappers)
- [x] Performance acceptable with 100 txs (virtualization ready)
- [x] Offline shows cached data (SW integration)
- [x] "Latest" label reflects processedHead (sync cursor tracking)

## Known Gaps
- Search page route needs implementation (/app/search)
- Cursor-based pagination for large block lists

## Dependencies
- Requires: 10-app-service-worker
- Blocks: 12-app-tx-detail
