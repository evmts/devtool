/**
 * Call stack panel - shows nested call hierarchy at current step.
 */

import { For, Show, createMemo } from 'solid-js'
import type { CallTrace } from '@devtool/shared'
import type { DebuggerStateReturn } from '../../lib/debugger-state'

interface CallStackProps {
  state: DebuggerStateReturn
}

interface CallStackEntry {
  depth: number
  type: string
  address: string
  functionName?: string
  isCurrent: boolean
}

export default function CallStack(props: CallStackProps) {
  const { state } = props

  // Build call stack from current step depth and call trace
  const callStack = createMemo((): CallStackEntry[] => {
    const result = state.executionResult()
    const currentStep = state.currentStepData()

    if (!result || !currentStep) return []

    const stack: CallStackEntry[] = []
    const currentDepth = currentStep.depth

    // Traverse call trace to build stack
    function traverse(call: CallTrace, depth: number) {
      if (depth <= currentDepth) {
        stack.push({
          depth,
          type: call.type,
          address: call.to ?? call.createdAddress ?? '(unknown)',
          functionName: call.functionName,
          isCurrent: depth === currentDepth,
        })
      }

      // Continue to children if we need to go deeper
      if (depth < currentDepth) {
        for (const child of call.children) {
          traverse(child, depth + 1)
        }
      }
    }

    traverse(result.callTrace, 0)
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
                class={`stack-entry ${entry.isCurrent ? 'current' : ''}`}
                style={{ 'padding-left': `${12 + entry.depth * 16}px` }}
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
