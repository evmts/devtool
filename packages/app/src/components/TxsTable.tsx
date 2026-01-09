import { createSignal, createEffect, For, Show, onCleanup } from 'solid-js'
import type { Transaction } from '../lib/api.js'
import { fetchTransactions, formatEth } from '../lib/api.js'
import { TruncatedText } from './ui/TruncatedText'

interface Props {
  /** Max rows to show */
  limit?: number
  /** Filter by block number */
  blockNumber?: number
  /** Show header with title */
  showHeader?: boolean
  /** Auto-refresh interval in ms (0 to disable) */
  refreshInterval?: number
}

export default function TxsTable(props: Props) {
  const [txs, setTxs] = createSignal<Transaction[]>([])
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
      const res = await fetchTransactions(limit(), props.blockNumber)
      if (res.error) {
        setError(res.error)
      } else if (res.data) {
        setTxs(res.data)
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

  function getMethodId(input: string): string {
    if (!input || input === '0x' || input.length < 10) return '-'
    return input.slice(0, 10)
  }

  return (
    <div class="table-wrapper">
      <Show when={props.showHeader}>
        <div class="d-flex align-items-center" style={{ padding: '16px', 'border-bottom': '1px solid var(--color-border)'}}>
          <span class="font-sans" style={{'font-weight': '600'}}>
            {props.blockNumber !== undefined
              ? `Transactions in Block #${props.blockNumber.toLocaleString()}`
              : 'Latest Transactions'}
          </span>
        </div>
      </Show>

      <div class="table-container">
        <table class="table table-responsive table-dividers" data-testid="txs-table">
          <thead>
            <tr>
              <th>Hash</th>
              <th>From</th>
              <th>To</th>
              <th>Method</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            <Show when={loading()}>
              <tr>
                <td colspan="5" class="text-center text-muted">Loading...</td>
              </tr>
            </Show>

            <Show when={error()}>
              <tr>
                <td colspan="5" class="text-center color-error">{error()}</td>
              </tr>
            </Show>

            <Show when={!loading() && !error() && txs().length > 0}>
              <For each={txs()}>
                {(tx) => (
                  <tr
                    class="table-row-clickable"
                    tabIndex={0}
                    role="link"
                    onClick={() => window.location.href = `/app/tx/${tx.hash}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        window.location.href = `/app/tx/${tx.hash}`
                      }
                    }}
                    data-testid={`tx-row-${tx.hash.slice(0, 10)}`}
                  >
                    <td data-label="Hash">
                      <a href={`/app/tx/${tx.hash}`} class="link" onClick={(e) => e.stopPropagation()}>
                        <TruncatedText text={tx.hash} startChars={6} endChars={4} />
                      </a>
                    </td>
                    <td data-label="From">
                      <a href={`/app/address/${tx.from}`} class="link" onClick={(e) => e.stopPropagation()}>
                        <TruncatedText text={tx.from} startChars={6} endChars={4} />
                      </a>
                    </td>
                    <td data-label="To">
                      {tx.to ? (
                        <a href={`/app/address/${tx.to}`} class="link" onClick={(e) => e.stopPropagation()}>
                          <TruncatedText text={tx.to} startChars={6} endChars={4} />
                        </a>
                      ) : (
                        <span class="text-warning font-sm">Contract Create</span>
                      )}
                    </td>
                    <td data-label="Method" class="text-muted font-sm">{getMethodId(tx.input)}</td>
                    <td data-label="Value" class="text-muted">{formatEth(tx.value)} ETH</td>
                  </tr>
                )}
              </For>
            </Show>

            <Show when={!loading() && !error() && txs().length === 0}>
              <tr>
                <td colspan="5" class="text-center text-muted">No transactions</td>
              </tr>
            </Show>
          </tbody>
        </table>
      </div>
    </div>
  )
}
