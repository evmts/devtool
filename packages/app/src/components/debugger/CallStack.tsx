/**
 * Call stack panel - shows nested call hierarchy at current step.
 * Builds stack by looking backwards through steps to find call entries.
 */

import { For, Show, createMemo } from 'solid-js'
import type { DebuggerStateReturn } from '../../lib/debugger-state'

interface CallStackProps {
  state: DebuggerStateReturn
}

interface CallStackEntry {
  depth: number
  type: string
  address: string
  functionName?: string
  stepIndex: number
  isCurrent: boolean
}

// Opcodes that represent calls and affect the call stack
const CALL_OPCODES = ['CALL', 'STATICCALL', 'DELEGATECALL', 'CALLCODE', 'CREATE', 'CREATE2']

export default function CallStack(props: CallStackProps) {
  const { state } = props

  // Build call stack by walking backwards from current step
  // This finds the actual active path, not siblings
  const callStack = createMemo((): CallStackEntry[] => {
    const steps = state.steps()
    const currentIdx = state.currentStep()
    const currentStep = state.currentStepData()
    const result = state.executionResult()

    if (!currentStep || !result) return []

    const targetDepth = currentStep.depth
    const stack: CallStackEntry[] = []

    // Add root call (depth 0) from call trace
    if (result.callTrace) {
      stack.push({
        depth: 0,
        type: result.callTrace.type,
        address: result.callTrace.to ?? result.callTrace.createdAddress ?? '(unknown)',
        functionName: result.callTrace.functionName,
        stepIndex: 0,
        isCurrent: targetDepth === 0,
      })
    }

    // Walk backwards to find call entries for each depth level
    // For each depth level 1..targetDepth, find the most recent CALL opcode
    // that increased depth to that level
    for (let d = 1; d <= targetDepth; d++) {
      // Walk backwards from current step to find the call that entered depth d
      for (let i = currentIdx; i >= 0; i--) {
        const step = steps[i]
        if (!step) continue

        // Found a step at depth d-1 that is a call opcode
        // (the call that created depth d)
        if (step.depth === d - 1 && CALL_OPCODES.includes(step.op)) {
          // For CALL opcodes, the target address is typically stack[1]
          // Stack order: gas, address, value, ... (varies by opcode)
          const targetAddress = step.stack?.[1] ?? '(unknown)'
          stack.push({
            depth: d,
            type: step.op,
            address: targetAddress,
            functionName: undefined, // Would need ABI lookup
            stepIndex: i,
            isCurrent: d === targetDepth,
          })
          break
        }
      }
    }

    return stack
  })

  // Shorten address for display
  function shortenAddress(addr: string): string {
    if (addr.length <= 13) return addr
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }

  return (
    <div class="call-stack">
      <div class="panel-header">
        <span>Call Stack</span>
        <span class="font-mono text-muted">Depth: {state.currentStepData()?.depth ?? 0}</span>
      </div>

      <div class="panel-content call-stack-list">
        <Show
          when={callStack().length > 0}
          fallback={
            <div class="text-center text-muted" style={{padding: '16px'}}>
              <span>No call stack available</span>
            </div>
          }
        >
          <For each={callStack()}>
            {(entry) => (
              <div
                class="call-stack-entry"
                classList={{
                  current: entry.isCurrent,
                  clickable: !entry.isCurrent,
                }}
                style={{ 'padding-left': `${12 + entry.depth * 16}px` }}
                onClick={() => !entry.isCurrent && state.stepToIndex(entry.stepIndex)}
              >
                <span class={`call-type type-${entry.type.toLowerCase()}`}>
                  {entry.type}
                </span>
                <span class="call-address" title={entry.address}>
                  {shortenAddress(entry.address)}
                </span>
                <Show when={entry.functionName}>
                  <span class="call-function">{entry.functionName}</span>
                </Show>
                <Show when={entry.isCurrent}>
                  <span class="call-current-marker">←</span>
                </Show>
              </div>
            )}
          </For>
        </Show>
      </div>
    </div>
  )
}
