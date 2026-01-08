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
    <div class="abi-container">
      <div class="abi-header">
        <div class="view-toggle">
          <button
            type="button"
            class="btn"
            classList={{ active: viewMode() === 'list' }}
            onClick={() => setViewMode('list')}
          >
            List View
          </button>
          <button
            type="button"
            class="btn"
            classList={{ active: viewMode() === 'json' }}
            onClick={() => setViewMode('json')}
          >
            JSON
          </button>
        </div>

        <button type="button" class="btn" onClick={copyABI}>
          Copy ABI
        </button>
      </div>

      <Show when={viewMode() === 'list'}>
        <div class="abi-controls">
          <input
            type="text"
            class="form-control abi-search"
            placeholder="Search functions..."
            value={search()}
            onInput={(e) => setSearch(e.currentTarget.value)}
          />
          <div class="filter-group">
            <button
              type="button"
              class="filter-btn"
              classList={{ active: filter() === 'all' }}
              onClick={() => setFilter('all')}
            >
              All
            </button>
            <button
              type="button"
              class="filter-btn"
              classList={{ active: filter() === 'read' }}
              onClick={() => setFilter('read')}
            >
              Read ({groupedItems().functions.filter(isReadFunction).length})
            </button>
            <button
              type="button"
              class="filter-btn"
              classList={{ active: filter() === 'write' }}
              onClick={() => setFilter('write')}
            >
              Write ({groupedItems().functions.filter((f) => !isReadFunction(f)).length})
            </button>
            <button
              type="button"
              class="filter-btn"
              classList={{ active: filter() === 'events' }}
              onClick={() => setFilter('events')}
            >
              Events ({groupedItems().events.length})
            </button>
            <button
              type="button"
              class="filter-btn"
              classList={{ active: filter() === 'errors' }}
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
                  <div class="abi-item-header">
                    <span class={`badge ${badge.class}`}>{badge.label}</span>
                    <span class="abi-item-name">{item.name}</span>
                    <span class="abi-item-sig">
                      {formatInputs(inputs)}
                      {item.type === 'function' && formatOutputs(outputs)}
                    </span>
                  </div>

                  <Show when={item.type === 'function'}>
                    <div class="abi-item-actions">
                      <a
                        href={`/app/simulate?to=${props.address}&fn=${item.name}`}
                        class="link"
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
            <div class="text-center text-muted" style={{padding: '40px 20px'}}>
              No matching items found
            </div>
          </Show>
        </div>
      </Show>

      <Show when={viewMode() === 'json'}>
        <div style={{padding: '16px', overflow: 'auto'}}>
          <CodeViewer
            code={JSON.stringify(props.abi, null, 2)}
            language="json"
            fileName="abi.json"
            showLineNumbers={true}
            maxHeight="calc(100vh - 300px)"
          />
        </div>
      </Show>
    </div>
  )
}
