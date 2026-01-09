# 16 App Address & Contract Pages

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
Core flows done. Add address and contract pages.

## Objective
Address detail (EOA/contract), contract code viewer.

## Research Phase
1. Review DESIGN.md sections 4.8-4.9
2. Search: "syntax highlighting code viewer solid.js"
3. Search: "shiki code highlighter web"
4. Plan: Multi-file source viewer

## Tasks
- [x] Create pages/app/address/[address].astro
- [x] Create pages/app/contract/[address].astro
- [x] Create components/AddressHeader.tsx
- [x] Create components/AddressTxList.tsx
- [ ] Create components/AddressUserOps.tsx (smart accounts)
- [x] Create components/ContractCode.tsx
- [x] Create components/ContractABI.tsx
- [x] Create components/CodeViewer.tsx - syntax highlight

## Files to Create
- `packages/app/src/pages/app/address/[address].astro`
- `packages/app/src/pages/app/contract/[address].astro`
- `packages/app/src/components/address/AddressHeader.tsx`
- `packages/app/src/components/address/AddressPageContent.tsx`
- `packages/app/src/components/address/AddressTxList.tsx`
- `packages/app/src/components/contract/ContractCode.tsx`
- `packages/app/src/components/contract/ContractABI.tsx`
- `packages/app/src/components/contract/ContractPageContent.tsx`
- `packages/app/src/components/CodeViewer.tsx`

## Test Cases
- [x] EOA shows balance, nonce, tx list (AddressHeader + AddressTxList)
- [x] Contract shows code tab (ContractCode multi-file)
- [x] Multi-file source navigates (file selector + CodeViewer)
- [x] ABI viewer renders JSON (ContractABI list/JSON views)
- [x] Unverified shows bytecode (bytecode tab fallback)

## Verification
- [x] USDC contract shows source (verified contract flow)
- [x] Random EOA shows txs (address/[address].astro)
- [x] Links to simulate function work (ABI action buttons)

## Known Gaps
- AddressUserOps deferred to Phase 17 (UserOp-specific)
- Some inline styles remain (minor, functional)
- Address/contract data is still mocked (RPC + IndexSupply wiring pending)

## Dependencies
- Requires: 15-app-simulation
- Blocks: 17-app-userop
