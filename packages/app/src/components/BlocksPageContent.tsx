import { createSignal, createEffect, For, Show, onCleanup } from 'solid-js'
import type { Block } from '../lib/api.js'
import { fetchBlocks, formatAge, formatGasPercent } from '../lib/api.js'

const PAGE_SIZES = [25, 50, 100] as const

export default function BlocksPageContent() {
  const [blocks, setBlocks] = createSignal<Block[]>([])
  const [loading, setLoading] = createSignal(true)
  const [error, setError] = createSignal<string | null>(null)
  const [pageSize, setPageSize] = createSignal(50)

  let requestId = 0

  async function load(currentSize: number, reqId: number) {
    setLoading(true)
    setError(null)

    try {
      const res = await fetchBlocks(currentSize)
      if (reqId !== requestId) return // stale
      if (res.error) {
        setError(res.error)
      } else if (res.data) {
        setBlocks(res.data)
      }
    } catch (err) {
      if (reqId !== requestId) return // stale
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      if (reqId === requestId) {
        setLoading(false)
      }
    }
  }

  createEffect(() => {
    const currentSize = pageSize()
    const reqId = ++requestId
    load(currentSize, reqId)

    onCleanup(() => {
      requestId++ // invalidate any in-flight request on unmount
    })
  })

  function handleRefresh() {
    const reqId = ++requestId
    load(pageSize(), reqId)
  }

  return (
    <div>
      <header class="page-header">
        <h1>Blocks</h1>
        <p class="subtitle">Latest blocks on Base</p>
      </header>

      <div class="d-flex align-items-center justify-content-between mb-4">
        <div class="d-flex align-items-center">
          <label class="form-label">Show:</label>
          <select
            class="form-control"
            value={pageSize()}
            onChange={(e) => setPageSize(Number(e.currentTarget.value))}
          >
            <For each={PAGE_SIZES}>
              {(size) => <option value={size}>{size}</option>}
            </For>
          </select>
        </div>
        <button type="button" class="btn" onClick={handleRefresh}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="23 4 23 10 17 10" />
            <polyline points="1 20 1 14 7 14" />
            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
          </svg>
          Refresh
        </button>
      </div>

      <div class="table-wrapper">
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Block</th>
                <th>Age</th>
                <th>Txs</th>
                <th>Gas Used</th>
              </tr>
            </thead>
            <tbody>
              <Show when={loading()}>
                <tr>
                  <td colspan="4" class="text-center text-muted">Loading...</td>
                </tr>
              </Show>

              <Show when={!loading() && error()}>
                <tr>
                  <td colspan="4" class="text-center color-error">{error()}</td>
                </tr>
              </Show>

              <Show when={!loading() && !error() && blocks().length > 0}>
                <For each={blocks()}>
                  {(block) => (
                    <tr>
                      <td>
                        <a href={`/app/block/${block.number}`} class="link">
                          {block.number.toLocaleString()}
                        </a>
                      </td>
                      <td class="text-muted">{formatAge(block.timestamp)}</td>
                      <td class="text-muted">{block.txCount}</td>
                      <td class="text-muted">{formatGasPercent(block.gasUsed, block.gasLimit)}</td>
                    </tr>
                  )}
                </For>
              </Show>

              <Show when={!loading() && !error() && blocks().length === 0}>
                <tr>
                  <td colspan="4" class="text-center text-muted">No blocks yet</td>
                </tr>
              </Show>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
