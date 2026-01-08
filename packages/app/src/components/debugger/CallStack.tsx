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
      <div class="stack-header">
        <span class="header-title">Call Stack</span>
        <span class="depth-info">Depth: {state.currentStepData()?.depth ?? 0}</span>
      </div>

      <div class="stack-list">
        <Show
          when={callStack().length > 0}
          fallback={
            <div class="empty-stack">
              <span>No call stack available</span>
            </div>
          }
        >
          <For each={callStack()}>
            {(entry) => (
              <div
                class={`stack-entry ${entry.isCurrent ? 'current' : ''} ${!entry.isCurrent ? 'clickable' : ''}`}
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
                  <span class="current-marker">&larr;</span>
                </Show>
              </div>
            )}
          </For>
        </Show>
      </div>

      <style>{`
        .call-stack {
          display: flex;
          flex-direction: column;
          height: 100%;
          background: var(--color-bg-panel);
          border-right: 1px solid var(--color-border);
        }

        .stack-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 12px;
          background: var(--color-bg);
          border-bottom: 1px solid var(--color-border);
          font-size: 12px;
          font-weight: 600;
        }

        .depth-info {
          color: var(--color-text-muted);
          font-weight: normal;
          font-family: var(--font-mono);
        }

        .stack-list {
          flex: 1;
          overflow-y: auto;
          padding: 8px 0;
        }

        .empty-stack {
          padding: 16px;
          text-align: center;
          color: var(--color-text-muted);
          font-size: 12px;
        }

        .stack-entry {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 12px;
          font-size: 12px;
        }

        .stack-entry.current {
          background: rgba(59, 130, 246, 0.1);
        }

        .stack-entry.clickable {
          cursor: pointer;
        }

        .stack-entry.clickable:hover {
          background: var(--color-bg-elevated);
        }

        .call-type {
          padding: 2px 6px;
          border-radius: 3px;
          font-family: var(--font-mono);
          font-size: 10px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .type-call { background: rgba(139, 92, 246, 0.15); color: #8b5cf6; }
        .type-staticcall { background: rgba(59, 130, 246, 0.15); color: #3b82f6; }
        .type-delegatecall { background: rgba(245, 158, 11, 0.15); color: #f59e0b; }
        .type-callcode { background: rgba(239, 68, 68, 0.15); color: #ef4444; }
        .type-create { background: rgba(16, 185, 129, 0.15); color: #10b981; }
        .type-create2 { background: rgba(16, 185, 129, 0.15); color: #10b981; }

        .call-address {
          font-family: var(--font-mono);
          color: var(--color-text-muted);
        }

        .call-function {
          color: var(--color-text);
          font-weight: 500;
        }

        .current-marker {
          color: #3b82f6;
          font-weight: bold;
        }
      `}</style>
    </div>
  )
}
