# 12 App Transaction Detail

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
- [ ] Create pages/app/tx/[hash].astro
- [ ] Create components/TxHeader.tsx - status, hash, actions
- [ ] Create components/TxTabs.tsx - tab container
- [ ] Create components/TxOverview.tsx
- [ ] Create components/TxTrace.tsx - calls-only tree
- [ ] Create components/TxEvents.tsx
- [ ] Create components/TxStateChanges.tsx
- [ ] Add UserOp panel when EntryPoint/UserOperationEvent present
- [ ] Create components/TraceTree.tsx - recursive trace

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
- [ ] Tx loads by hash
- [ ] All tabs render
- [ ] Trace tree expands/collapses
- [ ] Events decoded when ABI available
- [ ] State changes show old->new

## Verification
- [ ] Known failed tx shows revert reason
- [ ] Complex tx trace renders
- [ ] Tab switching is instant

## Dependencies
- Requires: 11-app-explorer
- Blocks: 13-app-tevm-worker, 14-app-debugger
