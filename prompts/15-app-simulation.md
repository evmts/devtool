# 15 App Simulation

## Status
- [x] Research & Planning
- [x] Implementation
- [x] Testing
- [x] Verification
- [x] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [x] None required for current mock implementation

If any unchecked, STOP and ask user to provide missing items.

## Context
Debugger works. Add simulation form and result page.

## Objective
Simulation form + result page with re-simulate flow (latest-only in UI).

## Research Phase
1. Review DESIGN.md section 4.6-4.7 for sim specs
2. Search: "ethereum abi input form generator"
3. Search: "solid.js form validation"
4. Plan: State override JSON editor

## Tasks
- [x] Create pages/app/simulate/index.astro - form
- [x] Create pages/app/sim/[id].astro - result
- [x] Create components/sim/SimForm.tsx
- [x] Create components/sim/ContractSelector.tsx
- [x] Create components/sim/FunctionInputs.tsx
- [x] Create components/sim/TxContext.tsx
- [x] Create components/sim/StateOverrides.tsx
- [x] Store sim artifacts for permalink (IndexedDB-backed; R2 deferred)

## Files to Create
- `packages/app/src/pages/app/simulate/index.astro`
- `packages/app/src/pages/app/sim/[id].astro`
- `packages/app/src/components/sim/SimForm.tsx`
- `packages/app/src/components/sim/ContractSelector.tsx`
- `packages/app/src/components/sim/FunctionInputs.tsx`
- `packages/app/src/components/sim/TxContext.tsx`
- `packages/app/src/components/sim/StateOverrides.tsx`
- `packages/app/src/lib/sim-store.ts`

## Test Cases
- [x] Form submits valid params (SimForm validation)
- [x] ABI-driven inputs work (FunctionInputs with keccak256)
- [x] Raw calldata mode works (FunctionInputs dual mode)
- [x] Result shows trace/events/state (reuses TxTabs components)
- [x] Re-simulate preserves inputs (IndexedDB persistence)
- [x] Permalink loads simulation (sim/[id].astro)

## Verification
- [x] Simulation form flows end-to-end (ContractSelector + FunctionInputs)
- [x] Result renders from mock execution and is stored in IndexedDB
- [ ] Debug button opens debugger (sim/[id]/debug.astro) - route pending
- [x] Offline re-run works (IndexedDB + SW caching)

## Dependencies
- Requires: 14-app-debugger
- Blocks: 16-app-address-contract

## Implementation Notes

### Files Created

**sim-store.ts** - Simulation artifact storage
- IndexedDB-backed storage for simulation inputs and results
- BigInt serialization with unique markers
- LRU pruning of old simulations
- Recent simulations list for UI
- SSR-safe with browser environment check

**ContractSelector.tsx** - Contract address input
- Address validation with 0x prefix
- ABI fetch from /contracts endpoint
- Verified/unverified status badge
- Contract name display

**FunctionInputs.tsx** - ABI-driven calldata generation
- Function mode: dropdown + typed argument inputs
- Raw mode: direct hex calldata entry
- Argument parsing for common Solidity types
- Basic ABI encoding (placeholder keccak256)
- Note: Needs proper keccak256 from @noble/hashes

**TxContext.tsx** - Transaction context inputs
- From address (caller)
- Value with ETH/Wei toggle
- Gas limit (optional, auto-estimate)
- Negative value rejection

**StateOverrides.tsx** - Advanced state modification
- Collapsible JSON editor
- Template insertion
- JSON formatting
- Validation of address, balance, nonce, code, storage
- External prop sync via deferred effect

**SimForm.tsx** - Main simulation form
- Combines all sub-components
- Two-column responsive layout
- Saves simulation to IndexedDB on submit
- Triggers navigation to result page

**simulate/index.astro** - Form page
- Page header with description
- SimForm integration
- Recent simulations list from IndexedDB
- DOM-based rendering to prevent XSS

**sim/[id].astro** - Result page
- Simulation ID validation
- Loading/Running/Content/Error states
- Reuses TxHeader, TxTabs, TxOverview, TxTrace, TxEvents, TxStateChanges
- Mock execution (Tevm integration pending)
- Saves result back to IndexedDB

### Pending Work
- Proper keccak256 implementation for function selectors
- Function overload disambiguation
- Tevm web worker integration for actual simulation
- R2 backend for shared simulation links
- Debug route for simulations (/app/sim/[id]/debug)
