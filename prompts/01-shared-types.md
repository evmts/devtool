# 01 Shared Types

## Status
- [x] Research & Planning
- [x] Implementation
- [x] Testing
- [x] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [x] None required for this phase

## Context
Monorepo initialized. Need core TypeScript types used across all packages.

## Objective
Define canonical schemas: SyncResponse (latest = processedHead), WriteSet (writes only), ContractArtifact (cache metadata), ExecutionResult, TraceStep, etc.

## Research Phase
1. Search: "tevm execution result type" - check tevm.sh/llms.txt
2. Search: "ethereum transaction trace schema"
3. Search: "eip-4337 useroperation type typescript"
4. Review ARCHITECTURE.md sections 4, 7, 8 for exact shapes
5. Plan: zod vs pure TS types (prefer pure TS for perf)

## Tasks
- [x] Create packages/shared/src/index.ts (barrel export)
- [x] Create schemas/sync.ts - SyncResponse, WriteSet, BlockSummary + wire types
- [x] Create schemas/contract.ts - ContractArtifact, Abi types
- [x] Create schemas/execution.ts - ExecutionResult, CallTrace, TraceStep, EventLog, StateChanges
- [x] Create schemas/userop.ts - UserOperation, PackedUserOperation, UserOpResult
- [x] Create schemas/rpc.ts - JSON-RPC request/response types, allowlist
- [x] Create schemas/common.ts - Address, Hash, Hex branded types with validation

## Files Created
- `packages/shared/src/index.ts` - barrel export for all types
- `packages/shared/src/schemas/common.ts` - branded primitives (Address, Hash, Hex, ChainId, BlockNumber, Timestamp)
- `packages/shared/src/schemas/sync.ts` - SyncResponse, WriteSet, BlockSummary + wire types for JSON serialization
- `packages/shared/src/schemas/contract.ts` - ContractArtifact, full ABI type system
- `packages/shared/src/schemas/execution.ts` - ExecutionResult, CallTrace, TraceStep, EventLog, StateChanges, SimulationRequest
- `packages/shared/src/schemas/userop.ts` - UserOperation (v0.6 + v0.7 packed), UserOpResult, EntryPoint constants
- `packages/shared/src/schemas/rpc.ts` - JSON-RPC 2.0 types, RPC_ALLOWLIST, RPC_DENYLIST, gateway types

## Test Cases
- [x] Types compile without errors (`pnpm typecheck` passes)
- [x] No any types in schemas (verified with grep)
- [x] Branded types prevent mixing Address/Hash (compile-time enforcement)

## Verification
- [x] Import from @devtool/shared works in other packages
- [x] No any types leaked

## Notes
- Wire types added for sync responses (bigint -> hex string for JSON serialization)
- Unchecked cast functions (asChainId, asBlockNumber, asTimestamp) added alongside validated constructors
- isHex validates hex chars and even length per code review feedback

## Dependencies
- Requires: 00-project-setup
- Blocks: 02-shared-utils, all workers, app
