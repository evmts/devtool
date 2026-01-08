# 10 App Service Worker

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
App shell exists. Need SW for offline, caching, sync coordination.

## Objective
Implement root-scope Service Worker with asset caching (Cache Storage), page/artifact caching (IndexedDB), and long-poll sync loop.

## Research Phase
1. Search: "service worker cache strategies 2024"
2. Search: "service worker background sync api"
3. Search: "workbox vs custom service worker"
4. Review ARCHITECTURE.md section 8 for SW responsibilities
5. Plan: Cache-first vs network-first per resource type

## Tasks
- [ ] Create src/sw/index.ts - main SW entry
- [ ] Create src/sw/cache.ts - caching strategies
- [ ] Create src/sw/sync.ts - long-poll sync loop
- [ ] Create src/sw/state.ts - epoch/cursor management
- [ ] Register SW in app shell
- [ ] Handle offline fallback
- [ ] Attach auth tokens to /rpc, /sync, /contracts
- [ ] Implement LRU/size-based eviction for IndexedDB

## Files to Create
- `packages/app/src/sw/index.ts`
- `packages/app/src/sw/cache.ts`
- `packages/app/src/sw/sync.ts`
- `packages/app/src/sw/state.ts`
- `packages/app/src/lib/sw-register.ts`

## Test Cases
- [ ] Assets cached on first visit
- [ ] Cached pages load offline
- [ ] Sync loop updates cursor
- [ ] Epoch invalidation clears stale cache
- [ ] 401 triggers single token refresh and retry

## Verification
- [ ] App works offline after first visit
- [ ] Sync catches up after gap
- [ ] Cache storage reasonable size

## Dependencies
- Requires: 09-app-shell
- Blocks: 11-18 app pages
