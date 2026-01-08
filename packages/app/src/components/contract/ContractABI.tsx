/**
 * Contract ABI viewer - displays ABI as interactive JSON with function list.
 */

import { For, Show, createSignal, createMemo } from 'solid-js'
import type { Abi, AbiFunctionItem, AbiEventItem, AbiErrorItem, AbiParameter } from '@devtool/shared'
import CodeViewer from '../CodeViewer'

interface ContractABIProps {
  /** Contract ABI */
  abi: Abi
  /** Contract address for simulate links */
  address: string
}

// ABI item types with name property
type NamedAbiItem = AbiFunctionItem | AbiEventItem | AbiErrorItem

export default function ContractABI(props: ContractABIProps) {
  const [viewMode, setViewMode] = createSignal<'list' | 'json'>('list')
  const [filter, setFilter] = createSignal<'all' | 'read' | 'write' | 'events' | 'errors'>('all')
  const [search, setSearch] = createSignal('')

  // Group ABI items by type
  const groupedItems = createMemo(() => {
    const functions: AbiFunctionItem[] = []
    const events: AbiEventItem[] = []
    const errors: AbiErrorItem[] = []

    for (const item of props.abi) {
      if (item.type === 'function') functions.push(item)
      else if (item.type === 'event') events.push(item)
      else if (item.type === 'error') errors.push(item)
    }

    return { functions, events, errors }
  })

  // Filter items based on selection and search
  const filteredItems = createMemo(() => {
    const { functions, events, errors } = groupedItems()
    const searchTerm = search().toLowerCase()
    const f = filter()

    let items: NamedAbiItem[] = []

    if (f === 'all' || f === 'read') {
      items.push(...functions.filter((fn) => isReadFunction(fn)))
    }
    if (f === 'all' || f === 'write') {
      items.push(...functions.filter((fn) => !isReadFunction(fn)))
    }
    if (f === 'all' || f === 'events') {
      items.push(...events)
    }
    if (f === 'all' || f === 'errors') {
      items.push(...errors)
    }

    if (searchTerm) {
      items = items.filter((item) => item.name.toLowerCase().includes(searchTerm))
    }

    return items
  })

  function isReadFunction(item: AbiFunctionItem): boolean {
    return item.stateMutability === 'view' || item.stateMutability === 'pure'
  }

  function getItemBadge(item: NamedAbiItem): { label: string; class: string } {
    if (item.type === 'event') return { label: 'Event', class: 'badge-event' }
    if (item.type === 'error') return { label: 'Error', class: 'badge-error' }
    if (item.type === 'function' && isReadFunction(item)) return { label: 'Read', class: 'badge-read' }
    return { label: 'Write', class: 'badge-write' }
  }

  function formatInputs(inputs?: readonly AbiParameter[]): string {
    if (!inputs || inputs.length === 0) return '()'
    const params = inputs.map((i: AbiParameter) => `${i.type}${i.name ? ` ${i.name}` : ''}`).join(', ')
    return `(${params})`
  }

  function formatOutputs(outputs?: readonly AbiParameter[]): string {
    if (!outputs || outputs.length === 0) return ''
    if (outputs.length === 1) return ` → ${outputs[0].type}`
    const types = outputs.map((o: AbiParameter) => o.type).join(', ')
    return ` → (${types})`
  }

  function copyABI() {
    navigator.clipboard.writeText(JSON.stringify(props.abi, null, 2))
  }

  return (
    <div class="contract-abi">
      <div class="abi-header">
        <div class="view-toggle">
          <button
            type="button"
            class={`toggle-btn ${viewMode() === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            List View
          </button>
          <button
            type="button"
            class={`toggle-btn ${viewMode() === 'json' ? 'active' : ''}`}
            onClick={() => setViewMode('json')}
          >
            JSON
          </button>
        </div>

        <button type="button" class="copy-btn" onClick={copyABI}>
          Copy ABI
        </button>
      </div>

      <Show when={viewMode() === 'list'}>
        <div class="list-controls">
          <input
            type="text"
            class="search-input"
            placeholder="Search functions..."
            value={search()}
            onInput={(e) => setSearch(e.currentTarget.value)}
          />
          <div class="filter-group">
            <button
              type="button"
              class={`filter-btn ${filter() === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All
            </button>
            <button
              type="button"
              class={`filter-btn ${filter() === 'read' ? 'active' : ''}`}
              onClick={() => setFilter('read')}
            >
              Read ({groupedItems().functions.filter(isReadFunction).length})
            </button>
            <button
              type="button"
              class={`filter-btn ${filter() === 'write' ? 'active' : ''}`}
              onClick={() => setFilter('write')}
            >
              Write ({groupedItems().functions.filter((f) => !isReadFunction(f)).length})
            </button>
            <button
              type="button"
              class={`filter-btn ${filter() === 'events' ? 'active' : ''}`}
              onClick={() => setFilter('events')}
            >
              Events ({groupedItems().events.length})
            </button>
            <button
              type="button"
              class={`filter-btn ${filter() === 'errors' ? 'active' : ''}`}
              onClick={() => setFilter('errors')}
            >
              Errors ({groupedItems().errors.length})
            </button>
          </div>
        </div>

        <div class="abi-list">
          <For each={filteredItems()}>
            {(item) => {
              const badge = getItemBadge(item)
              const inputs = 'inputs' in item ? item.inputs : undefined
              const outputs = item.type === 'function' ? item.outputs : undefined
              return (
                <div class="abi-item">
                  <div class="item-header">
                    <span class={`item-badge ${badge.class}`}>{badge.label}</span>
                    <span class="item-name">{item.name}</span>
                    <span class="item-signature">
                      {formatInputs(inputs)}
                      {item.type === 'function' && formatOutputs(outputs)}
                    </span>
                  </div>

                  <Show when={item.type === 'function'}>
                    <div class="item-actions">
                      <a
                        href={`/app/simulate?to=${props.address}&fn=${item.name}`}
                        class="action-link"
                      >
                        Simulate
                      </a>
                    </div>
                  </Show>
                </div>
              )
            }}
          </For>

          <Show when={filteredItems().length === 0}>
            <div class="empty-state">No matching items found</div>
          </Show>
        </div>
      </Show>

      <Show when={viewMode() === 'json'}>
        <div class="json-view">
          <CodeViewer
            code={JSON.stringify(props.abi, null, 2)}
            language="json"
            fileName="abi.json"
            showLineNumbers={true}
            maxHeight="calc(100vh - 300px)"
          />
        </div>
      </Show>

      <style>{`
        .contract-abi {
          display: flex;
          flex-direction: column;
          height: 100%;
        }

        .abi-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          background: var(--color-bg-panel);
          border-bottom: 1px solid var(--color-border);
        }

        .view-toggle {
          display: flex;
          gap: 4px;
        }

        .toggle-btn {
          padding: 6px 12px;
          background: transparent;
          border: 1px solid var(--color-border);
          border-radius: 4px;
          font-size: 12px;
          color: var(--color-text-muted);
          cursor: pointer;
        }

        .toggle-btn.active {
          background: var(--color-bg-elevated);
          color: var(--color-text);
        }

        .copy-btn {
          padding: 6px 12px;
          background: transparent;
          border: 1px solid var(--color-border);
          border-radius: 4px;
          font-size: 12px;
          color: var(--color-text-muted);
          cursor: pointer;
        }

        .copy-btn:hover {
          border-color: var(--color-text);
          color: var(--color-text);
        }

        .list-controls {
          display: flex;
          gap: 12px;
          padding: 12px 16px;
          border-bottom: 1px solid var(--color-border);
        }

        .search-input {
          flex: 1;
          padding: 6px 12px;
          background: var(--color-bg);
          border: 1px solid var(--color-border);
          border-radius: 4px;
          font-size: 13px;
          color: var(--color-text);
        }

        .search-input::placeholder {
          color: var(--color-text-muted);
        }

        .filter-group {
          display: flex;
          gap: 4px;
        }

        .filter-btn {
          padding: 4px 10px;
          background: transparent;
          border: 1px solid var(--color-border);
          border-radius: 4px;
          font-size: 11px;
          color: var(--color-text-muted);
          cursor: pointer;
        }

        .filter-btn.active {
          background: var(--color-primary);
          border-color: var(--color-primary);
          color: white;
        }

        .abi-list {
          flex: 1;
          overflow-y: auto;
        }

        .abi-item {
          padding: 12px 16px;
          border-bottom: 1px solid var(--color-border);
        }

        .abi-item:hover {
          background: var(--color-bg-elevated);
        }

        .item-header {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .item-badge {
          padding: 2px 6px;
          border-radius: 3px;
          font-size: 10px;
          font-weight: 600;
        }

        .badge-read {
          background: rgba(16, 185, 129, 0.15);
          color: #10b981;
        }

        .badge-write {
          background: rgba(245, 158, 11, 0.15);
          color: #f59e0b;
        }

        .badge-event {
          background: rgba(139, 92, 246, 0.15);
          color: #8b5cf6;
        }

        .badge-error {
          background: rgba(239, 68, 68, 0.15);
          color: #ef4444;
        }

        .item-name {
          font-weight: 600;
          font-size: 13px;
          color: var(--color-text);
        }

        .item-signature {
          font-family: var(--font-mono);
          font-size: 12px;
          color: var(--color-text-muted);
        }

        .item-actions {
          margin-top: 8px;
        }

        .action-link {
          font-size: 12px;
          color: var(--color-primary);
          text-decoration: none;
        }

        .action-link:hover {
          text-decoration: underline;
        }

        .json-view {
          flex: 1;
          padding: 16px;
          overflow: auto;
        }

        .empty-state {
          padding: 40px 20px;
          text-align: center;
          color: var(--color-text-muted);
        }

        @media (max-width: 768px) {
          .list-controls {
            flex-direction: column;
          }

          .filter-group {
            overflow-x: auto;
          }
        }
      `}</style>
    </div>
  )
}
