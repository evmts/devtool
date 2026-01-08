import { createSignal, createEffect, For, Show, onCleanup } from 'solid-js'
import type { Block } from '../lib/api.js'
import { fetchBlocks, formatAge, formatGasPercent } from '../lib/api.js'

interface Props {
  /** Max rows to show */
  limit?: number
  /** Show View All link */
  showViewAll?: boolean
  /** Auto-refresh interval in ms (0 to disable) */
  refreshInterval?: number
}

export default function BlocksTable(props: Props) {
  const [blocks, setBlocks] = createSignal<Block[]>([])
  const [loading, setLoading] = createSignal(true)
  const [error, setError] = createSignal<string | null>(null)

  const limit = () => props.limit ?? 10
  let inFlight = false
  let timeoutId: ReturnType<typeof setTimeout> | null = null
  let disposed = false

  async function load() {
    if (inFlight || disposed) return
    inFlight = true

    try {
      const res = await fetchBlocks(limit())
      if (res.error) {
        setError(res.error)
      } else if (res.data) {
        setBlocks(res.data)
        setError(null)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
      inFlight = false
    }
  }

  function scheduleRefresh(interval: number) {
    if (interval <= 0 || disposed) return
    timeoutId = setTimeout(async () => {
      if (disposed) return
      await load()
      scheduleRefresh(interval)
    }, interval)
  }

  createEffect(() => {
    disposed = false
    load()

    const interval = props.refreshInterval ?? 0
    scheduleRefresh(interval)

    onCleanup(() => {
      disposed = true
      if (timeoutId) clearTimeout(timeoutId)
    })
  })

  return (
    <div class="blocks-table">
      <Show when={props.showViewAll}>
        <div class="table-header">
          <span class="table-title">Latest Blocks</span>
          <a href="/app/blocks" class="view-all">View all</a>
        </div>
      </Show>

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

            <Show when={error()}>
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
                    <td class="age">{formatAge(block.timestamp)}</td>
                    <td class="txs">{block.txCount}</td>
                    <td class="gas">{formatGasPercent(block.gasUsed, block.gasLimit)}</td>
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

      <style>{`
        .blocks-table {
          width: 100%;
        }
        .table-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px;
          border-bottom: 1px solid var(--color-border);
        }
        .table-title {
          font-size: 14px;
          font-weight: 600;
        }
        .view-all {
          font-size: 13px;
          color: var(--color-primary);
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
        .age, .txs, .gas {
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
