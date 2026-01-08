# 01 Shared Types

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
Monorepo initialized. Need core TypeScript types used across all packages.

## Objective
Define canonical schemas: SyncResponse, WriteSet, ContractArtifact, ExecutionResult, TraceStep, etc.

## Research Phase
1. Search: "tevm execution result type" - check tevm.sh/llms.txt
2. Search: "ethereum transaction trace schema"
3. Search: "eip-4337 useroperation type typescript"
4. Review ARCHITECTURE.md sections 4, 7, 8 for exact shapes
5. Plan: zod vs pure TS types (prefer pure TS for perf)

## Tasks
- [ ] Create packages/shared/src/index.ts (barrel export)
- [ ] Create schemas/sync.ts - SyncResponse, WriteSet, BlockSummary
- [ ] Create schemas/contract.ts - ContractArtifact
- [ ] Create schemas/execution.ts - ExecutionResult, CallTrace, TraceStep
- [ ] Create schemas/userop.ts - UserOperation, UserOpResult
- [ ] Create schemas/rpc.ts - RPC request/response types
- [ ] Create schemas/common.ts - Address, Hash, Hex branded types

## Files to Create
- `packages/shared/src/index.ts`
- `packages/shared/src/schemas/sync.ts`
- `packages/shared/src/schemas/contract.ts`
- `packages/shared/src/schemas/execution.ts`
- `packages/shared/src/schemas/userop.ts`
- `packages/shared/src/schemas/rpc.ts`
- `packages/shared/src/schemas/common.ts`
- `packages/shared/tsconfig.json`

## Test Cases
- [ ] Types compile without errors
- [ ] Example objects satisfy types
- [ ] Branded types prevent mixing Address/Hash

## Verification
- [ ] Import from @devtool/shared works in other packages
- [ ] No any types leaked

## Dependencies
- Requires: 00-project-setup
- Blocks: 02-shared-utils, all workers, app
