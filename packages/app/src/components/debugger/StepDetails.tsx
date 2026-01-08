/**
 * Step details panel - shows stack, memory, and storage at current step.
 */

import { For, Show, createSignal } from 'solid-js'
import type { DebuggerStateReturn } from '../../lib/debugger-state'

interface StepDetailsProps {
  state: DebuggerStateReturn
}

type DetailTab = 'stack' | 'memory' | 'storage'

export default function StepDetails(props: StepDetailsProps) {
  const { state } = props
  const [activeTab, setActiveTab] = createSignal<DetailTab>('stack')

  const currentStep = () => state.currentStepData()

  // Format hex value for display
  function formatHex(hex: string, maxLen = 66): string {
    if (hex.length <= maxLen) return hex
    return `${hex.slice(0, maxLen - 3)}...`
  }

  // Format stack value with optional decimal conversion
  function formatStackValue(hex: string): { hex: string; decimal?: string } {
    const clean = hex.startsWith('0x') ? hex.slice(2) : hex
    const decimal = clean.length <= 16 ? BigInt(`0x${clean}`).toString() : undefined
    return { hex, decimal }
  }

  // Parse memory into 32-byte chunks
  function parseMemory(memory?: string): Array<{ offset: number; value: string }> {
    if (!memory) return []

    const clean = memory.startsWith('0x') ? memory.slice(2) : memory
    const chunks: Array<{ offset: number; value: string }> = []

    for (let i = 0; i < clean.length; i += 64) {
      const value = clean.slice(i, i + 64)
      if (value && value !== '0'.repeat(64)) {
        chunks.push({ offset: i / 2, value: `0x${value}` })
      }
    }

    return chunks
  }

  // Parse storage into entries
  function parseStorage(storage?: Record<string, string>): Array<{ slot: string; value: string }> {
    if (!storage) return []
    return Object.entries(storage).map(([slot, value]) => ({ slot, value }))
  }

  return (
    <div class="step-details">
      <div class="details-header">
        <div class="tab-bar">
          <button
            type="button"
            class={`tab ${activeTab() === 'stack' ? 'active' : ''}`}
            onClick={() => setActiveTab('stack')}
          >
            Stack
            <Show when={currentStep()?.stack?.length}>
              <span class="tab-count">{currentStep()?.stack?.length}</span>
            </Show>
          </button>
          <Show when={state.showMemory()}>
            <button
              type="button"
              class={`tab ${activeTab() === 'memory' ? 'active' : ''}`}
              onClick={() => setActiveTab('memory')}
            >
              Memory
            </button>
          </Show>
          <Show when={state.showStorage()}>
            <button
              type="button"
              class={`tab ${activeTab() === 'storage' ? 'active' : ''}`}
              onClick={() => setActiveTab('storage')}
            >
              Storage
              <Show when={currentStep()?.storage && Object.keys(currentStep()!.storage!).length > 0}>
                <span class="tab-count">{Object.keys(currentStep()?.storage ?? {}).length}</span>
              </Show>
            </button>
          </Show>
        </div>

        <Show when={currentStep()}>
          <div class="step-meta">
            <span class="meta-item">
              <span class="meta-label">Gas:</span>
              <span class="meta-value">{currentStep()?.gas?.toString()}</span>
            </span>
            <span class="meta-item">
              <span class="meta-label">Cost:</span>
              <span class="meta-value">{currentStep()?.gasCost?.toString()}</span>
            </span>
          </div>
        </Show>
      </div>

      <div class="details-content">
        <Show when={activeTab() === 'stack'}>
          <div class="stack-view">
            <Show
              when={currentStep()?.stack && currentStep()!.stack.length > 0}
              fallback={<div class="empty-view">Stack is empty</div>}
            >
              <For each={currentStep()?.stack ?? []}>
                {(value, index) => {
                  const formatted = formatStackValue(value)
                  return (
                    <div class="stack-item">
                      <span class="stack-index">{index()}</span>
                      <span class="stack-value" title={value}>
                        {formatHex(formatted.hex)}
                      </span>
                      <Show when={formatted.decimal}>
                        <span class="stack-decimal">({formatted.decimal})</span>
                      </Show>
                    </div>
                  )
                }}
              </For>
            </Show>
          </div>
        </Show>

        <Show when={activeTab() === 'memory'}>
          <div class="memory-view">
            <Show
              when={parseMemory(currentStep()?.memory).length > 0}
              fallback={<div class="empty-view">Memory is empty</div>}
            >
              <For each={parseMemory(currentStep()?.memory)}>
                {(chunk) => (
                  <div class="memory-chunk">
                    <span class="memory-offset">
                      {chunk.offset.toString(16).padStart(4, '0')}
                    </span>
                    <span class="memory-value" title={chunk.value}>
                      {formatHex(chunk.value)}
                    </span>
                  </div>
                )}
              </For>
            </Show>
          </div>
        </Show>

        <Show when={activeTab() === 'storage'}>
          <div class="storage-view">
            <Show
              when={parseStorage(currentStep()?.storage).length > 0}
              fallback={<div class="empty-view">No storage accessed</div>}
            >
              <For each={parseStorage(currentStep()?.storage)}>
                {(entry) => (
                  <div class="storage-entry">
                    <div class="storage-slot">
                      <span class="slot-label">Slot:</span>
                      <span class="slot-value" title={entry.slot}>
                        {formatHex(entry.slot, 22)}
                      </span>
                    </div>
                    <div class="storage-value-row">
                      <span class="value-label">Value:</span>
                      <span class="value-value" title={entry.value}>
                        {formatHex(entry.value)}
                      </span>
                    </div>
                  </div>
                )}
              </For>
            </Show>
          </div>
        </Show>
      </div>

      <style>{`
        .step-details {
          display: flex;
          flex-direction: column;
          height: 100%;
          background: var(--color-bg-panel);
        }

        .details-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0 12px;
          background: var(--color-bg);
          border-bottom: 1px solid var(--color-border);
        }

        .tab-bar {
          display: flex;
        }

        .tab {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 10px 14px;
          background: transparent;
          border: none;
          border-bottom: 2px solid transparent;
          color: var(--color-text-muted);
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
        }

        .tab:hover {
          color: var(--color-text);
        }

        .tab.active {
          color: var(--color-text);
          border-bottom-color: var(--color-primary);
        }

        .tab-count {
          padding: 1px 5px;
          background: var(--color-bg-elevated);
          border-radius: 10px;
          font-size: 10px;
        }

        .step-meta {
          display: flex;
          gap: 16px;
          font-size: 11px;
          font-family: var(--font-mono);
        }

        .meta-item {
          display: flex;
          gap: 4px;
        }

        .meta-label {
          color: var(--color-text-muted);
        }

        .meta-value {
          color: var(--color-text);
        }

        .details-content {
          flex: 1;
          overflow-y: auto;
          font-family: var(--font-mono);
          font-size: 12px;
        }

        .empty-view {
          padding: 24px;
          text-align: center;
          color: var(--color-text-muted);
        }

        .stack-view,
        .memory-view,
        .storage-view {
          padding: 8px 0;
        }

        .stack-item,
        .memory-chunk {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 4px 12px;
        }

        .stack-item:hover,
        .memory-chunk:hover {
          background: var(--color-bg-elevated);
        }

        .stack-index {
          width: 24px;
          text-align: right;
          color: var(--color-text-muted);
          flex-shrink: 0;
        }

        .stack-value,
        .memory-value {
          color: var(--color-text);
          word-break: break-all;
        }

        .stack-decimal {
          color: var(--color-text-muted);
          font-size: 11px;
        }

        .memory-offset {
          width: 40px;
          color: var(--color-text-muted);
          flex-shrink: 0;
        }

        .storage-entry {
          padding: 8px 12px;
          border-bottom: 1px solid var(--color-border);
        }

        .storage-entry:last-child {
          border-bottom: none;
        }

        .storage-slot,
        .storage-value-row {
          display: flex;
          gap: 8px;
          margin-bottom: 4px;
        }

        .slot-label,
        .value-label {
          color: var(--color-text-muted);
          width: 40px;
          flex-shrink: 0;
        }

        .slot-value,
        .value-value {
          color: var(--color-text);
          word-break: break-all;
        }
      `}</style>
    </div>
  )
}
