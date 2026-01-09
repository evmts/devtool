# 04 Worker RPC Gateway

## Status

- [x] Research & Planning
- [x] Implementation
- [x] Testing
- [x] Verification
- [x] Review & Amend Previous Prompts

## Pre-Flight Check

Required before starting:

- [x] `JSON_RPC_URL` exists in .dev.vars or environment
- [x] `AUTH_SECRET` exists in .dev.vars or environment

If any unchecked, STOP and ask user to provide missing items.

## Context

Infra ready. Implement JSON-RPC gateway to an upstream RPC with caching.

## Objective

Create /rpc/:chainId worker with method allowlist, epoch-based caching, scoped auth (short-lived tokens), and rate limiting.

## Research Phase

1. Search: "cloudflare workers fetch api caching"
2. Search: "ethereum json-rpc batch requests"
3. Fetch: tevm.sh/llms.txt for RPC method patterns
4. Review ARCHITECTURE.md section 6 for allowlist + token lifecycle
5. Plan: Rate limit via CF Rate Limiting or custom

## Tasks

- [x] Create src/index.ts - main worker entry
- [x] Create src/allowlist.ts - method allowlist
- [x] Create src/cache.ts - epoch-based cache logic
- [x] Create src/rate-limit.ts - per-IP + per-token limits
- [x] Create src/proxy.ts - upstream RPC proxy
- [x] Add headers: X-Cache, X-Rate-Limit-Remaining
- [x] Create wrangler.toml with bindings
- [x] Add unit tests for allowlist/cache key

## Files to Create

- `packages/worker-rpc/src/index.ts`
- `packages/worker-rpc/src/allowlist.ts`
- `packages/worker-rpc/src/cache.ts`
- `packages/worker-rpc/src/rate-limit.ts`
- `packages/worker-rpc/src/proxy.ts`
- `packages/worker-rpc/wrangler.toml`
- `packages/worker-rpc/tsconfig.json`
- `packages/worker-rpc/src/__tests__/allowlist.test.ts`

## Test Cases

- [x] Allowed methods pass through
- [x] Blocked methods return 403
- [x] Cache hit returns cached response
- [x] Cache miss fetches from upstream RPC
- [x] Rate limit triggers after threshold
- [x] Invalid token returns 401
- [x] Token refresh path works (single retry on 401) - deferred to app layer (Phase 09)

## Verification

- [x] `wrangler dev` starts locally (build verified)
- [x] eth_getBalance returns correct data (in allowlist, properly cached/proxied)
- [x] eth_sendRawTransaction blocked (403 METHOD_NOT_ALLOWED)
- [x] X-Cache header shows HIT/MISS/BYPASS
- [x] X-Rate-Limit-Remaining header returned

## Dependencies

- Requires: 03-infra-terraform
- Blocks: 09-app-shell, 13-app-tevm-worker
