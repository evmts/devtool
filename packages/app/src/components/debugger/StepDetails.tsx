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
      <div class="details-tabs">
        <div class="tab-bar">
          <button
            type="button"
            class="tab-btn"
            classList={{ active: activeTab() === 'stack' }}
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
              class="tab-btn"
              classList={{ active: activeTab() === 'memory' }}
              onClick={() => setActiveTab('memory')}
            >
              Memory
            </button>
          </Show>
          <Show when={state.showStorage()}>
            <button
              type="button"
              class="tab-btn"
              classList={{ active: activeTab() === 'storage' }}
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

      <div class="panel-content font-mono" style={{'font-size': '13px'}}>
        <Show when={activeTab() === 'stack'}>
          <div style={{'padding': '8px 0'}}>
            <Show
              when={currentStep()?.stack && currentStep()!.stack.length > 0}
              fallback={<div class="details-content-empty">Stack is empty</div>}
            >
              <For each={currentStep()?.stack ?? []}>
                {(value, index) => {
                  const formatted = formatStackValue(value)
                  return (
                    <div class="stack-item">
                      <span class="stack-index">{index()}</span>
                      <span class="font-mono" title={value}>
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
          <div style={{'padding': '8px 0'}}>
            <Show
              when={parseMemory(currentStep()?.memory).length > 0}
              fallback={<div class="details-content-empty">Memory is empty</div>}
            >
              <For each={parseMemory(currentStep()?.memory)}>
                {(chunk) => (
                  <div class="memory-chunk">
                    <span class="memory-offset">
                      {chunk.offset.toString(16).padStart(4, '0')}
                    </span>
                    <span class="font-mono" title={chunk.value}>
                      {formatHex(chunk.value)}
                    </span>
                  </div>
                )}
              </For>
            </Show>
          </div>
        </Show>

        <Show when={activeTab() === 'storage'}>
          <div>
            <Show
              when={parseStorage(currentStep()?.storage).length > 0}
              fallback={<div class="details-content-empty">No storage accessed</div>}
            >
              <For each={parseStorage(currentStep()?.storage)}>
                {(entry) => (
                  <div class="storage-entry">
                    <div class="storage-slot">
                      <span class="storage-label">Slot:</span>
                      <span class="storage-slot-value" title={entry.slot}>
                        {formatHex(entry.slot, 22)}
                      </span>
                    </div>
                    <div class="storage-value">
                      <span class="storage-label">Value:</span>
                      <span class="storage-value-value" title={entry.value}>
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
    </div>
  )
}
