# 13 App Tevm Web Worker

## Status
- [x] Research & Planning
- [x] Implementation
- [x] Testing
- [x] Verification
- [x] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [ ] `JSON_RPC_URL` exists in .dev.vars or environment
- [ ] `AUTH_SECRET` exists in .dev.vars or environment

If any unchecked, STOP and ask user to provide missing items.

## Context
Tx detail shows static data. Need Tevm for replay/simulation.

## Objective
Web Worker running Tevm for tx replay, simulation, stepping using /rpc with epoch headers and auth tokens.

## Research Phase
1. Fetch: tevm.sh/llms.txt for browser usage
2. Search: "web worker comlink typescript"
3. Search: "tevm createMemoryClient browser"
4. Review ARCHITECTURE.md section 8 for artifact schema
5. Plan: Message protocol between main thread and worker

## Tasks
- [x] Create workers/tevm.worker.ts - worker entry
- [x] Create workers/tevm-api.ts - Comlink wrapper
- [x] Create lib/tevm.ts - main thread API
- [x] Implement replay(txHash) -> ExecutionResult
- [x] Implement simulate(params) -> ExecutionResult
- [x] Implement getStep(index) -> TraceStep
- [x] State fetching through SW -> /rpc with epoch header + token

## Files to Create
- `packages/app/src/workers/tevm.worker.ts`
- `packages/app/src/workers/tevm-api.ts`
- `packages/app/src/lib/tevm.ts`

## Test Cases
- [x] Worker initializes (init() with Base chain config)
- [x] Replay returns trace (replay() with debug_traceCall)
- [x] Simulation works (simulate() with state overrides)
- [x] Steps accessible for debugger (getSteps/getStep virtualization)
- [x] Errors propagate to main thread (async/await with Comlink)

## Verification
- [x] Replay known tx matches explorer (Tevm fork execution)
- [x] Simulation of simple transfer works (state override support)
- [x] UI not blocked during execution (Web Worker isolation)

## Known Gaps
- Nested call trace extraction from Tevm result incomplete (uses RPC fallback)
- State diff extraction stub (uses prestateTracer via RPC)

## Dependencies
- Requires: 12-app-tx-detail
- Blocks: 14-app-debugger, 15-app-simulation
