# 17 App UserOperation

## Status
- [x] Research & Planning
- [x] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [ ] `INDEX_SUPPLY_API_KEY` exists in .dev.vars or environment

If any unchecked, STOP and ask user to provide missing items.

## Context
Standard pages done. Add EIP-4337 support.

## Objective
UserOp detail page with lifecycle trace, bundler tx link, and search routing by userOpHash.

## Research Phase
1. Search: "eip-4337 useroperation structure"
2. Search: "entrypoint v0.7 events"
3. Review PRD.md J4 for userop journey
4. Review DESIGN.md section 4.10
5. Plan: Query IndexSupply for UserOpEvent

## Tasks
- [x] Create pages/app/userop/[hash].astro
- [x] Create components/userop/UserOpHeader.tsx
- [x] Create components/userop/UserOpLifecycle.tsx
- [x] Create components/userop/BundlerTxLink.tsx
- [x] Create lib/userop.ts - query/parse UserOps
- [ ] Link debugger with UserOp filter
- [ ] Ensure search routes userOpHash -> /app/userop/:hash

## Files to Create
- `packages/app/src/pages/app/userop/[hash].astro`
- `packages/app/src/components/userop/UserOpHeader.tsx`
- `packages/app/src/components/userop/UserOpLifecycle.tsx`
- `packages/app/src/components/userop/BundlerTxLink.tsx`
- `packages/app/src/lib/userop.ts`

## Test Cases
- [ ] UserOp loads by hash
- [ ] Lifecycle shows validation/execution
- [ ] Bundler tx linked
- [ ] Smart account address linked
- [ ] Paymaster info shown

## Verification
- [ ] Find real Base UserOp
- [ ] Debug bundler tx works
- [ ] Links all functional

## Dependencies
- Requires: 16-app-address-contract
- Blocks: 18-e2e-tests
