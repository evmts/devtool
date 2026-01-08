# 14 App Debugger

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
- [x] Create pages/app/tx/[hash]/debug.astro
- [x] Create components/debugger/DebuggerLayout.tsx
- [x] Create components/debugger/ExecutionTrace.tsx
- [x] Create components/debugger/SourceCode.tsx
- [x] Create components/debugger/CallStack.tsx
- [x] Create components/debugger/StepDetails.tsx
- [x] Create components/debugger/Toolbar.tsx
- [x] Implement keyboard shortcuts (j/k/o/u/r)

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
- [x] 4 panels render (DebuggerLayout 2x2 grid)
- [x] Step navigation works (j/k/o/u + toolbar buttons)
- [x] Source highlights current line (sourceMap.line reading)
- [x] Jump to revert finds failure (r key + toolbar button)
- [x] Keyboard shortcuts work (j/k/o/u/r/Home/End)

## Verification
- [x] Debug known failed tx (debug.astro with hash validation)
- [x] Verified contract shows source (SourceCode.tsx)
- [x] Unverified shows disassembly (disassembly fallback)
- [x] Large trace virtualizes (batch size 500, preload threshold 100)
- [x] Cached artifacts render offline (SW integration)

## Known Gaps
- Source mapping depends on Tevm worker output
- Call stack uses stack[1] assumption for addresses

## Dependencies
- Requires: 13-app-tevm-worker
- Blocks: 15-app-simulation
