# 14 App Debugger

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
Tevm worker provides steps. Build 4-panel debugger UI.

## Objective
Tenderly-like debugger: trace, source, stack, details panels with offline support from cached artifacts.

## Research Phase
1. Review DESIGN.md section 4.5 for debugger spec
2. Review TENDERLY_RESEARCH.md for panel layout
3. Search: "monaco editor web worker source maps"
4. Search: "evm opcode to source line mapping"
5. Plan: Step navigation (over, out, jump to revert)

## Tasks
- [ ] Create pages/app/tx/[hash]/debug.astro
- [ ] Create components/debugger/DebuggerLayout.tsx
- [ ] Create components/debugger/ExecutionTrace.tsx
- [ ] Create components/debugger/SourceCode.tsx
- [ ] Create components/debugger/CallStack.tsx
- [ ] Create components/debugger/StepDetails.tsx
- [ ] Create components/debugger/Toolbar.tsx
- [ ] Implement keyboard shortcuts (j/k/o/u/r)

## Files to Create
- `packages/app/src/pages/app/tx/[hash]/debug.astro`
- `packages/app/src/components/debugger/DebuggerLayout.tsx`
- `packages/app/src/components/debugger/ExecutionTrace.tsx`
- `packages/app/src/components/debugger/SourceCode.tsx`
- `packages/app/src/components/debugger/CallStack.tsx`
- `packages/app/src/components/debugger/StepDetails.tsx`
- `packages/app/src/components/debugger/Toolbar.tsx`
- `packages/app/src/lib/debugger-state.ts`

## Test Cases
- [ ] 4 panels render
- [ ] Step navigation works
- [ ] Source highlights current line
- [ ] Jump to revert finds failure
- [ ] Keyboard shortcuts work

## Verification
- [ ] Debug known failed tx
- [ ] Verified contract shows source
- [ ] Unverified shows disassembly
- [ ] Large trace virtualizes
- [ ] Cached artifacts render offline

## Dependencies
- Requires: 13-app-tevm-worker
- Blocks: 15-app-simulation
