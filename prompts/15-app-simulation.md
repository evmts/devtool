# 15 App Simulation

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
Debugger works. Add simulation form and result page.

## Objective
Simulation form + result page with re-simulate flow (latest-only in UI).

## Research Phase
1. Review DESIGN.md section 4.6-4.7 for sim specs
2. Search: "ethereum abi input form generator"
3. Search: "solid.js form validation"
4. Plan: State override JSON editor

## Tasks
- [ ] Create pages/app/simulate/index.astro - form
- [ ] Create pages/app/sim/[id].astro - result
- [ ] Create components/sim/SimForm.tsx
- [ ] Create components/sim/ContractSelector.tsx
- [ ] Create components/sim/FunctionInputs.tsx
- [ ] Create components/sim/TxContext.tsx
- [ ] Create components/sim/StateOverrides.tsx
- [ ] Store sim artifacts for permalink (R2-backed; re-run on miss)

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
- [ ] Form submits valid params
- [ ] ABI-driven inputs work
- [ ] Raw calldata mode works
- [ ] Result shows trace/events/state
- [ ] Re-simulate preserves inputs
- [ ] Permalink loads simulation

## Verification
- [ ] Simulate USDC transfer
- [ ] Result matches expected
- [ ] Debug button opens debugger
- [ ] Offline re-run works (cached)

## Dependencies
- Requires: 14-app-debugger
- Blocks: 16-app-address-contract
