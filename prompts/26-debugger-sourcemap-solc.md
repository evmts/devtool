# 26 Debugger Source Maps (solc in SW)

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [ ] Read Tevm llms.txt
- [ ] Read Voltaire llms.txt

## Context
We need source-mapped stepping in the debugger. Verified sources come from whatsabi (/contracts). Compile in the Service Worker using solc and cache sourcemap bundles for offline use. Map EVM PCs to source file/line per call frame (including inner calls).

## Objective
Implement solc-based source mapping so debugger steps highlight the correct source line across nested contract calls. Use SW for compilation and caching. Degrade to disassembly when missing or mismatched.

## Research Phase
1. Review solc sourcemap format (relative fields; deployedBytecode.sourceMap)
2. Confirm EVM stack layout for CALL/DELEGATECALL/STATICCALL/CALLCODE/CREATE/CREATE2
3. Check Tevm trace shape (pc, depth, stack ordering)
4. Decide solc version loading strategy (soljson cache by version)

## Tasks
- [ ] Extend `@devtool/shared` ContractArtifact to include compile inputs (compiler version + settings or standard JSON input)
- [ ] Update worker-contracts to parse verified metadata (Sourcify/Etherscan) into solc input + compilerVersion
- [ ] Add SW solc module to compile contracts and produce SourceMapBundle (pcMap, sourceList, compileStatus)
- [ ] Cache SourceMapBundle in IndexedDB keyed by bytecodeHash + compilerVersion (LRU size cap)
- [ ] Add SW postMessage protocol for compile requests + responses
- [ ] Implement call-frame tracking and PC -> SourceLocation mapping in app/tevm worker
- [ ] Update debugger state to attach `sourceMap` to TraceStep entries
- [ ] Update SourceCode panel to show contract context + file dropdown + compile status

## Files to Create
- `packages/app/src/sw/solc.ts`
- `packages/app/src/lib/source-maps.ts`

## Tests
- [ ] Unit: parse solc sourceMap and build pcMap for PUSH opcodes
- [ ] Unit: call-frame tracking across CALL/DELEGATECALL/RETURN
- [ ] E2E: open debugger on verified tx, see source highlight
- [ ] E2E: unverified contract falls back to disassembly

## Verification
- [ ] Source highlight tracks step changes across inner calls
- [ ] Compile cache reused when revisiting debugger offline
- [ ] Bytecode mismatch shows "Unverified" or "Mismatch" badge
- [ ] No regressions in existing debugger controls

## Dependencies
- Requires: 14-app-debugger
- Requires: 05-worker-contracts
- Requires: 10-app-service-worker
