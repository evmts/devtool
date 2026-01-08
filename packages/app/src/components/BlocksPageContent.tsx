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
    <div class="blocks-page">
      <header class="page-header">
        <h1>Blocks</h1>
        <p class="subtitle">Latest blocks on Base</p>
      </header>

      <div class="controls">
        <div class="page-size">
          <label>Show:</label>
          <select
            value={pageSize()}
            onChange={(e) => setPageSize(Number(e.currentTarget.value))}
          >
            <For each={PAGE_SIZES}>
              {(size) => <option value={size}>{size}</option>}
            </For>
          </select>
        </div>
        <button type="button" class="refresh-btn" onClick={handleRefresh}>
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
          <table>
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
                  <td colspan="4" class="loading">Loading...</td>
                </tr>
              </Show>

              <Show when={!loading() && error()}>
                <tr>
                  <td colspan="4" class="error">{error()}</td>
                </tr>
              </Show>

              <Show when={!loading() && !error()}>
                <For each={blocks()}>
                  {(block) => (
                    <tr>
                      <td>
                        <a href={`/app/block/${block.number}`} class="block-link">
                          {block.number.toLocaleString()}
                        </a>
                      </td>
                      <td class="muted">{formatAge(block.timestamp)}</td>
                      <td class="muted">{block.txCount}</td>
                      <td class="muted">{formatGasPercent(block.gasUsed, block.gasLimit)}</td>
                    </tr>
                  )}
                </For>
              </Show>

              <Show when={!loading() && !error() && blocks().length === 0}>
                <tr>
                  <td colspan="4" class="empty">No blocks yet</td>
                </tr>
              </Show>
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        .blocks-page {
          max-width: 1200px;
          margin: 0 auto;
        }
        .page-header {
          margin-bottom: 24px;
        }
        .page-header h1 {
          font-size: 24px;
          font-weight: 600;
          margin-bottom: 4px;
        }
        .subtitle {
          color: var(--color-text-muted);
        }
        .controls {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }
        .page-size {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .page-size label {
          font-size: 14px;
          color: var(--color-text-muted);
        }
        .page-size select {
          background: var(--color-bg-elevated);
          border: 1px solid var(--color-border);
          border-radius: 4px;
          padding: 6px 12px;
          color: var(--color-text);
          font-size: 14px;
          cursor: pointer;
        }
        .refresh-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          background: var(--color-bg-elevated);
          border: 1px solid var(--color-border);
          border-radius: 6px;
          color: var(--color-text);
          font-size: 14px;
          cursor: pointer;
          transition: background 0.15s ease;
        }
        .refresh-btn:hover {
          background: var(--color-bg-panel);
        }
        .table-wrapper {
          background: var(--color-bg-elevated);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          overflow: hidden;
        }
        .table-container {
          overflow-x: auto;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
        }
        th, td {
          padding: 10px 16px;
          text-align: left;
          border-bottom: 1px solid var(--color-border);
        }
        th {
          background: var(--color-bg-panel);
          color: var(--color-text-muted);
          font-weight: 500;
          font-size: 12px;
          text-transform: uppercase;
        }
        td {
          font-family: var(--font-mono);
        }
        .block-link {
          color: var(--color-primary);
        }
        .muted {
          color: var(--color-text-muted);
        }
        .loading, .error, .empty {
          text-align: center;
          color: var(--color-text-muted);
          font-family: var(--font-sans);
        }
        .error {
          color: var(--color-error);
        }
      `}</style>
    </div>
  )
}
