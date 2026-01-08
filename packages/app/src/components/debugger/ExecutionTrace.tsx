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
      <div class="panel-header">
        <span>Execution Trace</span>
        <span class="text-muted font-mono">{state.totalSteps()} steps</span>
      </div>

      <div class="panel-content trace-list">
        <For each={visibleSteps()}>
          {({ step, index }) => (
            <div
              class="trace-list-row"
              classList={{
                active: index === state.currentStep(),
                error: !!step.error,
              }}
              onClick={() => state.stepToIndex(index)}
            >
              <span class="trace-step-index">{index}</span>
              <span class="trace-step-depth" style={{ 'padding-left': `${step.depth * 12}px` }}>
                {step.depth > 0 && <span class="trace-depth-marker">{'|'.repeat(step.depth)}</span>}
              </span>
              <span class={`trace-step-op op-${getOpcodeCategory(step.op)}`}>
                {step.op}
              </span>
              <span class="trace-step-gas">
                {step.gasCost.toString()}
              </span>
              <Show when={step.error}>
                <span class="trace-step-error" title={step.error}>
                  ⚠️
                </span>
              </Show>
            </div>
          )}
        </For>
      </div>
    </div>
  )
}
