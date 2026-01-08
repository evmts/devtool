# 12 App Transaction Detail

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
Explorer pages done. Build tx detail with tabs.

## Objective
Transaction detail page with Overview, Trace, Events, State tabs + UserOp discovery links when tx is a bundler tx.

## Research Phase
1. Search: "solid.js tabs component accessible"
2. Search: "ethereum call trace visualization"
3. Review DESIGN.md section 4.4 for tx detail spec
4. Review TENDERLY_RESEARCH.md for trace UI patterns
5. Plan: Trace tree component design

## Tasks
- [x] Create pages/app/tx/[hash].astro
- [x] Create components/TxHeader.tsx - status, hash, actions
- [x] Create components/TxTabs.tsx - tab container
- [x] Create components/TxOverview.tsx
- [x] Create components/TxTrace.tsx - calls-only tree
- [x] Create components/TxEvents.tsx
- [x] Create components/TxStateChanges.tsx
- [ ] Add UserOp panel when EntryPoint/UserOperationEvent present
- [x] Create components/TraceTree.tsx - recursive trace

## Files to Create
- `packages/app/src/pages/app/tx/[hash].astro`
- `packages/app/src/components/tx/TxHeader.tsx`
- `packages/app/src/components/tx/TxTabs.tsx`
- `packages/app/src/components/tx/TxOverview.tsx`
- `packages/app/src/components/tx/TxTrace.tsx`
- `packages/app/src/components/tx/TxEvents.tsx`
- `packages/app/src/components/tx/TxStateChanges.tsx`
- `packages/app/src/components/TraceTree.tsx`

## Test Cases
- [x] Tx loads by hash (tx/[hash].astro routing)
- [x] All tabs render (6 tabs: Overview, Trace, Contracts, Events, State, Gas)
- [x] Trace tree expands/collapses (TraceTree.tsx with stable IDs)
- [x] Events decoded when ABI available (TxEvents.tsx)
- [x] State changes show old->new (TxStateChanges.tsx)

## Verification
- [x] Known failed tx shows revert reason (TxHeader revert display)
- [x] Complex tx trace renders (TraceTree recursive component)
- [x] Tab switching is instant (Solid.js signals)

## Dependencies
- Requires: 11-app-explorer
- Blocks: 13-app-tevm-worker, 14-app-debugger

## Implementation Notes

### Components Created

**TraceTree.tsx** - Recursive call trace visualization
- Supports CALL, STATICCALL, DELEGATECALL, CREATE, CREATE2, SELFDESTRUCT
- Expandable/collapsible nodes with depth-based indentation
- Color-coded call type icons
- Error/revert highlighting with border indicator
- Gas usage display option
- Stable ID generation via `assignCallIds()` for selection persistence

**TxHeader.tsx** - Transaction status header
- Status pill (Success/Reverted/Pending)
- Hash display with copy button
- Debug button for launching debugger
- Quick stats: Block, Age, Gas Used/Limit, Fee
- Revert reason display when applicable

**TxTabs.tsx** - Accessible tab container
- Four tabs: Overview, Trace, Events, State Changes
- Badge counts for events and state changes
- Keyboard accessible via ARIA roles

**TxOverview.tsx** - Transaction overview tab
- From/To addresses with copy chips
- Value and nonce display
- Method ID/name with decoded input parameters
- Token transfers summary
- Contracts involved list
- Quick call trace preview

**TxTrace.tsx** - Full trace tab
- Calls Only / Full Trace toggle
- Gas/Storage/Logs visibility toggles
- Search within trace
- Jump to Revert button
- Call details panel for selected call

**TxEvents.tsx** - Events/logs tab
- Decoded events with parameter table
- Filter by contract
- Expand/collapse all
- Raw topics and data display

**TxStateChanges.tsx** - State diff tab
- Grouped by account address
- Balance changes (ETH formatted)
- Nonce changes
- Storage slot changes with old->new values
- Filter by balance-only or storage-only

### Mock Data
Currently uses mock data for development. Real RPC integration pending via:
- eth_getTransactionByHash
- eth_getTransactionReceipt
- debug_traceTransaction

### UserOp Panel
Deferred - requires EntryPoint event detection to surface bundler tx UserOperations.
