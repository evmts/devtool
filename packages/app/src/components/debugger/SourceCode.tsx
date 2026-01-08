/**
 * Source code panel - displays contract source with highlighted current line.
 * Falls back to disassembly for unverified contracts.
 */

import { Show, createMemo, For } from 'solid-js'
import type { TraceStep } from '@devtool/shared'
import type { DebuggerStateReturn } from '../../lib/debugger-state'

interface SourceCodeProps {
  state: DebuggerStateReturn
  /** Contract source code (if available) */
  source?: string
  /** Contract name */
  contractName?: string
}

// Common EVM opcodes with descriptions for disassembly view
const OPCODE_DESCRIPTIONS: Record<string, string> = {
  STOP: 'Halts execution',
  ADD: 'Addition operation',
  MUL: 'Multiplication operation',
  SUB: 'Subtraction operation',
  DIV: 'Integer division operation',
  SDIV: 'Signed integer division',
  MOD: 'Modulo operation',
  SMOD: 'Signed modulo',
  ADDMOD: 'Addition modulo',
  MULMOD: 'Multiplication modulo',
  EXP: 'Exponential operation',
  SIGNEXTEND: 'Sign extend',
  LT: 'Less-than comparison',
  GT: 'Greater-than comparison',
  SLT: 'Signed less-than',
  SGT: 'Signed greater-than',
  EQ: 'Equality comparison',
  ISZERO: 'Simple not operator',
  AND: 'Bitwise AND',
  OR: 'Bitwise OR',
  XOR: 'Bitwise XOR',
  NOT: 'Bitwise NOT',
  BYTE: 'Retrieve single byte',
  SHL: 'Shift left',
  SHR: 'Shift right',
  SAR: 'Arithmetic shift right',
  SHA3: 'Keccak-256 hash',
  ADDRESS: 'Current address',
  BALANCE: 'Get balance',
  ORIGIN: 'Transaction origin',
  CALLER: 'Message caller',
  CALLVALUE: 'Message value',
  CALLDATALOAD: 'Load calldata',
  CALLDATASIZE: 'Calldata size',
  CALLDATACOPY: 'Copy calldata',
  CODESIZE: 'Code size',
  CODECOPY: 'Copy code',
  GASPRICE: 'Gas price',
  EXTCODESIZE: 'External code size',
  EXTCODECOPY: 'Copy external code',
  RETURNDATASIZE: 'Return data size',
  RETURNDATACOPY: 'Copy return data',
  EXTCODEHASH: 'External code hash',
  BLOCKHASH: 'Block hash',
  COINBASE: 'Block beneficiary',
  TIMESTAMP: 'Block timestamp',
  NUMBER: 'Block number',
  DIFFICULTY: 'Block difficulty',
  GASLIMIT: 'Block gas limit',
  CHAINID: 'Chain ID',
  SELFBALANCE: 'Contract balance',
  BASEFEE: 'Base fee',
  POP: 'Remove from stack',
  MLOAD: 'Load from memory',
  MSTORE: 'Store to memory',
  MSTORE8: 'Store byte to memory',
  SLOAD: 'Load from storage',
  SSTORE: 'Store to storage',
  JUMP: 'Unconditional jump',
  JUMPI: 'Conditional jump',
  PC: 'Program counter',
  MSIZE: 'Memory size',
  GAS: 'Remaining gas',
  JUMPDEST: 'Jump destination',
  PUSH1: 'Push 1 byte',
  DUP1: 'Duplicate 1st item',
  SWAP1: 'Swap 1st and 2nd',
  LOG0: 'Log with 0 topics',
  LOG1: 'Log with 1 topic',
  LOG2: 'Log with 2 topics',
  LOG3: 'Log with 3 topics',
  LOG4: 'Log with 4 topics',
  CREATE: 'Create contract',
  CALL: 'Message call',
  CALLCODE: 'Message call (code)',
  RETURN: 'Return from call',
  DELEGATECALL: 'Delegate call',
  CREATE2: 'Create2 contract',
  STATICCALL: 'Static call',
  REVERT: 'Revert execution',
  INVALID: 'Invalid opcode',
  SELFDESTRUCT: 'Destroy contract',
}

export default function SourceCode(props: SourceCodeProps) {
  const { state, source, contractName } = props

  const currentStep = () => state.currentStepData()

  // Parse source into lines
  const sourceLines = createMemo(() => {
    if (source) {
      return source.split('\n')
    }
    return []
  })

  // Get current source line from step's sourceMap
  const currentSourceLine = createMemo(() => {
    const step = currentStep()
    return step?.sourceMap?.line ?? null
  })

  // Generate disassembly from steps if no source
  const disassemblyLines = createMemo(() => {
    if (source) return []

    const steps = state.steps()
    const lines: Array<{ pc: number; op: string; description: string }> = []
    const seenPcs = new Set<number>()

    for (const step of steps) {
      if (!seenPcs.has(step.pc)) {
        seenPcs.add(step.pc)
        const desc = OPCODE_DESCRIPTIONS[step.op] || ''
        lines.push({ pc: step.pc, op: step.op, description: desc })
      }
    }

    return lines.sort((a, b) => a.pc - b.pc)
  })

  // Current PC for highlighting in disassembly
  const currentPc = () => currentStep()?.pc ?? null

  return (
    <div class="source-code">
      <div class="panel-header" style={{gap: '12px'}}>
        <span>
          {source ? (contractName || 'Source Code') : 'Disassembly'}
        </span>
        <Show when={!source}>
          <span class="badge badge-error" style={{'font-size': '10px'}}>Unverified</span>
        </Show>
        <Show when={currentStep()}>
          <span class="font-mono text-muted" style={{'margin-left': 'auto'}}>PC: {currentStep()?.pc}</span>
        </Show>
      </div>

      <div class="panel-content font-mono" style={{'font-size': '13px', 'padding': '8px 0'}}>
        <Show
          when={source}
          fallback={
            <div>
              <For each={disassemblyLines()}>
                {(line) => (
                  <div class="disasm-line" classList={{active: line.pc === currentPc()}}>
                    <span class="disasm-pc">{line.pc.toString(16).padStart(4, '0')}</span>
                    <span class="disasm-op">{line.op}</span>
                    <span class="disasm-desc">{line.description}</span>
                  </div>
                )}
              </For>
            </div>
          }
        >
          <div>
            <For each={sourceLines()}>
              {(line, index) => (
                <div class="source-line" classList={{active: index() + 1 === currentSourceLine()}}>
                  <span class="line-number">{index() + 1}</span>
                  <span class="line-content">
                    <pre>{line || ' '}</pre>
                  </span>
                </div>
              )}
            </For>
          </div>
        </Show>
      </div>
    </div>
  )
}
