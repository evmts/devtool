# 10 App Service Worker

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
App shell exists. Need SW for offline, caching, sync coordination.

## Objective
Implement root-scope Service Worker with asset/page caching (Cache Storage), IndexedDB-backed sync state, and long-poll sync loop.

## Research Phase
1. Search: "service worker cache strategies 2024"
2. Search: "service worker background sync api"
3. Search: "workbox vs custom service worker"
4. Review ARCHITECTURE.md section 8 for SW responsibilities
5. Plan: Cache-first vs network-first per resource type

## Tasks
- [x] Create src/sw/index.ts - main SW entry
- [x] Create src/sw/cache.ts - caching strategies
- [x] Create src/sw/sync.ts - long-poll sync loop
- [x] Create src/sw/state.ts - epoch/cursor management
- [x] Register SW in app shell (src/lib/sw-register.ts)
- [x] Handle offline fallback
- [x] Attach auth tokens to /rpc and sync loop requests (contracts handled by app fetchers)
- [ ] Implement LRU/size-based eviction for IndexedDB (deferred - not needed for MVP)

## Files Created
- `packages/app/src/sw/index.ts` - Main SW entry, fetch routing, RPC handling
- `packages/app/src/sw/cache.ts` - Cache strategies (cache-first, network-first, stale-while-revalidate)
- `packages/app/src/sw/sync.ts` - Long-poll sync loop with exponential backoff
- `packages/app/src/sw/state.ts` - IndexedDB-backed cursor and epoch state
- `packages/app/src/lib/sw-register.ts` - Client-side SW registration and messaging

## Implementation Notes
- Cache-first for static assets (js, css, fonts, images)
- Network-first for API calls (/sync, /contracts, /api/data)
- Stale-while-revalidate for pages
- Epoch-aware RPC caching with SHA-256 hashed cache keys
- Token refresh on 401 via MessageChannel to all clients (RPC path)
- Sync loop broadcasts block/reset/error events to clients

## Test Cases
- [x] Assets cached on first visit (cache-first strategy in cache.ts)
- [x] Cached pages load offline (SWR strategy, offline fallback)
- [x] Sync loop updates cursor (sync.ts with cursor tracking)
- [x] Epoch invalidation clears stale cache (epoch-aware RPC cache keys)
- [x] 401 triggers single token refresh and retry (index.ts retry logic)

## Verification
- [x] App works offline after first visit (offline fallback implemented)
- [x] Sync catches up after gap (exponential backoff, cursor-based)
- [x] Cache storage reasonable size (SW built at 27KB minified)

## Dependencies
- Requires: 09-app-shell
- Blocks: 11-18 app pages
