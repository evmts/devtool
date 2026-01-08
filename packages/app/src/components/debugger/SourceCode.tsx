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
      <div class="source-header">
        <span class="header-title">
          {source ? (contractName || 'Source Code') : 'Disassembly'}
        </span>
        <Show when={!source}>
          <span class="unverified-badge">Unverified</span>
        </Show>
        <Show when={currentStep()}>
          <span class="pc-info">PC: {currentStep()?.pc}</span>
        </Show>
      </div>

      <div class="source-content">
        <Show
          when={source}
          fallback={
            <div class="disassembly">
              <For each={disassemblyLines()}>
                {(line) => (
                  <div
                    class={`disasm-line ${line.pc === currentPc() ? 'active' : ''}`}
                  >
                    <span class="disasm-pc">{line.pc.toString(16).padStart(4, '0')}</span>
                    <span class="disasm-op">{line.op}</span>
                    <span class="disasm-desc">{line.description}</span>
                  </div>
                )}
              </For>
            </div>
          }
        >
          <div class="source-lines">
            <For each={sourceLines()}>
              {(line, index) => (
                <div
                  class={`source-line ${index() + 1 === currentSourceLine() ? 'active' : ''}`}
                >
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

      <style>{`
        .source-code {
          display: flex;
          flex-direction: column;
          height: 100%;
          background: var(--color-bg-panel);
        }

        .source-header {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 12px;
          background: var(--color-bg);
          border-bottom: 1px solid var(--color-border);
          font-size: 12px;
          font-weight: 600;
        }

        .unverified-badge {
          padding: 2px 6px;
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
          border-radius: 3px;
          font-size: 10px;
          font-weight: 500;
        }

        .pc-info {
          margin-left: auto;
          font-family: var(--font-mono);
          color: var(--color-text-muted);
          font-weight: normal;
        }

        .source-content {
          flex: 1;
          overflow: auto;
          font-family: var(--font-mono);
          font-size: 12px;
        }

        .source-lines,
        .disassembly {
          padding: 8px 0;
        }

        .source-line,
        .disasm-line {
          display: flex;
          padding: 2px 12px;
          line-height: 1.5;
        }

        .source-line.active,
        .disasm-line.active {
          background: rgba(59, 130, 246, 0.15);
        }

        .line-number {
          width: 40px;
          text-align: right;
          padding-right: 12px;
          color: var(--color-text-muted);
          user-select: none;
          flex-shrink: 0;
        }

        .line-content {
          flex: 1;
          overflow-x: auto;
        }

        .line-content pre {
          margin: 0;
          white-space: pre;
        }

        .disasm-pc {
          width: 50px;
          color: var(--color-text-muted);
          flex-shrink: 0;
        }

        .disasm-op {
          width: 100px;
          color: var(--color-primary);
          font-weight: 500;
          flex-shrink: 0;
        }

        .disasm-desc {
          color: var(--color-text-muted);
          font-style: italic;
        }
      `}</style>
    </div>
  )
}
