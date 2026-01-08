/**
 * Execution trace panel - shows opcode-by-opcode execution.
 * Virtualizes rendering for large traces.
 */

import { For, Show, createMemo, createEffect } from 'solid-js'
import type { TraceStep } from '@devtool/shared'
import type { DebuggerStateReturn } from '../../lib/debugger-state'

interface ExecutionTraceProps {
  state: DebuggerStateReturn
}

// Opcode categories for coloring
const CALL_OPCODES = ['CALL', 'STATICCALL', 'DELEGATECALL', 'CALLCODE', 'CREATE', 'CREATE2']
const STORAGE_OPCODES = ['SLOAD', 'SSTORE']
const MEMORY_OPCODES = ['MLOAD', 'MSTORE', 'MSTORE8', 'MSIZE']
const STACK_OPCODES = ['PUSH', 'POP', 'DUP', 'SWAP']
const CONTROL_OPCODES = ['JUMP', 'JUMPI', 'JUMPDEST', 'STOP', 'RETURN', 'REVERT', 'INVALID']
const LOG_OPCODES = ['LOG0', 'LOG1', 'LOG2', 'LOG3', 'LOG4']

function getOpcodeCategory(op: string): string {
  if (CALL_OPCODES.includes(op)) return 'call'
  if (STORAGE_OPCODES.includes(op)) return 'storage'
  if (MEMORY_OPCODES.includes(op)) return 'memory'
  if (op.startsWith('PUSH') || STACK_OPCODES.some(s => op.startsWith(s))) return 'stack'
  if (CONTROL_OPCODES.includes(op)) return 'control'
  if (LOG_OPCODES.includes(op)) return 'log'
  return 'default'
}

/** Threshold for preloading more steps (when within N steps of loaded range edge) */
const PRELOAD_THRESHOLD = 100

export default function ExecutionTrace(props: ExecutionTraceProps) {
  const { state } = props

  // Get visible steps for rendering (virtualized window)
  const visibleSteps = createMemo(() => {
    const all = state.steps()
    const current = state.currentStep()

    // Show steps around current position
    const windowSize = 50
    const start = Math.max(0, current - windowSize)
    const end = Math.min(all.length, current + windowSize)

    return all.slice(start, end).map((step, i) => ({
      step,
      index: start + i,
    })).filter(item => item.step !== undefined) // Filter out sparse array holes
  })

  // Effect to preload more steps when approaching loaded range edge
  createEffect(() => {
    const current = state.currentStep()
    const loadedEnd = state.loadedEnd()
    const loadedStart = state.loadedStart()
    const total = state.totalSteps()

    // Preload if approaching end of loaded range
    if (current >= loadedEnd - PRELOAD_THRESHOLD && loadedEnd < total && !state.isLoadingMore()) {
      state.ensureStepLoaded(loadedEnd)
    }

    // Preload if approaching start of loaded range
    if (current <= loadedStart + PRELOAD_THRESHOLD && loadedStart > 0 && !state.isLoadingMore()) {
      state.ensureStepLoaded(loadedStart - 1)
    }
  })

  return (
    <div class="execution-trace">
      <div class="trace-header">
        <span class="header-title">Execution Trace</span>
        <span class="step-info">
          {state.totalSteps()} steps
        </span>
      </div>

      <div class="trace-list">
        <For each={visibleSteps()}>
          {({ step, index }) => (
            <div
              class={`trace-row ${index === state.currentStep() ? 'active' : ''} ${step.error ? 'error' : ''}`}
              onClick={() => state.stepToIndex(index)}
            >
              <span class="step-index">{index}</span>
              <span class="step-depth" style={{ 'padding-left': `${step.depth * 12}px` }}>
                {step.depth > 0 && <span class="depth-marker">{'|'.repeat(step.depth)}</span>}
              </span>
              <span class={`step-opcode opcode-${getOpcodeCategory(step.op)}`}>
                {step.op}
              </span>
              <span class="step-gas">
                {step.gasCost.toString()}
              </span>
              <Show when={step.error}>
                <span class="step-error" title={step.error}>
                  &#x26A0;
                </span>
              </Show>
            </div>
          )}
        </For>
      </div>

      <style>{`
        .execution-trace {
          display: flex;
          flex-direction: column;
          height: 100%;
          background: var(--color-bg-panel);
          border-right: 1px solid var(--color-border);
        }

        .trace-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 12px;
          background: var(--color-bg);
          border-bottom: 1px solid var(--color-border);
          font-size: 12px;
          font-weight: 600;
        }

        .step-info {
          color: var(--color-text-muted);
          font-weight: normal;
        }

        .trace-list {
          flex: 1;
          overflow-y: auto;
          font-family: var(--font-mono);
          font-size: 12px;
        }

        .trace-row {
          display: flex;
          align-items: center;
          padding: 4px 8px;
          cursor: pointer;
          border-left: 3px solid transparent;
        }

        .trace-row:hover {
          background: var(--color-bg-elevated);
        }

        .trace-row.active {
          background: rgba(59, 130, 246, 0.1);
          border-left-color: #3b82f6;
        }

        .trace-row.error {
          background: rgba(239, 68, 68, 0.05);
        }

        .trace-row.error.active {
          background: rgba(239, 68, 68, 0.15);
          border-left-color: #ef4444;
        }

        .step-index {
          width: 50px;
          color: var(--color-text-muted);
          text-align: right;
          padding-right: 8px;
          flex-shrink: 0;
        }

        .step-depth {
          flex-shrink: 0;
        }

        .depth-marker {
          color: var(--color-border);
          margin-right: 4px;
        }

        .step-opcode {
          flex: 1;
          font-weight: 500;
        }

        .opcode-call { color: #8b5cf6; }
        .opcode-storage { color: #f59e0b; }
        .opcode-memory { color: #10b981; }
        .opcode-stack { color: var(--color-text-muted); }
        .opcode-control { color: #ef4444; }
        .opcode-log { color: #3b82f6; }
        .opcode-default { color: var(--color-text); }

        .step-gas {
          width: 60px;
          text-align: right;
          color: var(--color-text-muted);
          font-size: 11px;
        }

        .step-error {
          margin-left: 8px;
          color: #ef4444;
        }
      `}</style>
    </div>
  )
}
