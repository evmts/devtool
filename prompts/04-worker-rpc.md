# 04 Worker RPC Gateway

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
Infra ready. Implement JSON-RPC gateway to Alchemy with caching.

## Objective
Create /rpc/:chainId worker with method allowlist, epoch-based caching, scoped auth (short-lived tokens), and rate limiting.

## Research Phase
1. Search: "cloudflare workers fetch api caching"
2. Search: "ethereum json-rpc batch requests"
3. Fetch: tevm.sh/llms.txt for RPC method patterns
4. Review ARCHITECTURE.md section 6 for allowlist + token lifecycle
5. Plan: Rate limit via CF Rate Limiting or custom

## Tasks
- [ ] Create src/index.ts - main worker entry
- [ ] Create src/allowlist.ts - method allowlist
- [ ] Create src/cache.ts - epoch-based cache logic
- [ ] Create src/rate-limit.ts - per-IP + per-token limits
- [ ] Create src/proxy.ts - upstream Alchemy proxy
- [ ] Add headers: X-Processed-Head, X-Cache
- [ ] Create wrangler.toml with bindings
- [ ] Add unit tests for allowlist/cache key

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
- [ ] Allowed methods pass through
- [ ] Blocked methods return 403
- [ ] Cache hit returns cached response
- [ ] Cache miss fetches from Alchemy
- [ ] Rate limit triggers after threshold
- [ ] Invalid token returns 401
- [ ] Token refresh path works (single retry on 401)

## Verification
- [ ] `wrangler dev` starts locally
- [ ] eth_getBalance returns correct data
- [ ] eth_sendRawTransaction blocked
- [ ] X-Cache header shows HIT/MISS

## Dependencies
- Requires: 03-infra-terraform
- Blocks: 09-app-shell, 13-app-tevm-worker
