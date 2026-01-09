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
      const res = await fetchBlocks()
      if (res.error) {
        setError(res.error)
      } else if (res.data) {
        setBlocks((res.data.blocks ?? []).slice(0, limit()))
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
    <div class="table-wrapper">
      <Show when={props.showViewAll}>
        <div class="d-flex align-items-center justify-content-between" style={{ padding: '16px', 'border-bottom': '1px solid var(--color-border)'}}>
          <span class="font-sans" style={{'font-weight': '600'}}>Latest Blocks</span>
          <a href="/app/blocks" class="link">View all</a>
        </div>
      </Show>

      <div class="table-container">
        <table class="table table-responsive table-dividers" data-testid="blocks-table">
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

            <Show when={error()}>
              <tr>
                <td colspan="4" class="text-center color-error">{error()}</td>
              </tr>
            </Show>

            <Show when={!loading() && !error() && blocks().length > 0}>
              <For each={blocks()}>
                {(block) => (
                  <tr
                    class="table-row-clickable"
                    tabIndex={0}
                    role="link"
                    onClick={() => window.location.href = `/app/block/${block.number}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        window.location.href = `/app/block/${block.number}`
                      }
                    }}
                    data-testid={`block-row-${block.number}`}
                  >
                    <td data-label="Block">
                      <a href={`/app/block/${block.number}`} class="link" onClick={(e) => e.stopPropagation()}>
                        {block.number.toLocaleString()}
                      </a>
                    </td>
                    <td data-label="Age" class="text-muted">{formatAge(block.timestamp)}</td>
                    <td data-label="Txs" class="text-muted">{block.txCount}</td>
                    <td data-label="Gas Used" class="text-muted">{formatGasPercent(block.gasUsed, block.gasLimit)}</td>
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
  )
}
