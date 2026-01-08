import { createSignal, createEffect, For, Show, onCleanup } from 'solid-js'
import type { Transaction } from '../lib/api.js'
import { fetchTransactions, formatAge, formatEth, shortenHash, shortenAddress } from '../lib/api.js'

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
    <div class="txs-table">
      <Show when={props.showHeader}>
        <div class="table-header">
          <span class="table-title">
            {props.blockNumber !== undefined
              ? `Transactions in Block #${props.blockNumber.toLocaleString()}`
              : 'Latest Transactions'}
          </span>
        </div>
      </Show>

      <div class="table-container">
        <table>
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
                <td colspan="5" class="loading">Loading...</td>
              </tr>
            </Show>

            <Show when={error()}>
              <tr>
                <td colspan="5" class="error">{error()}</td>
              </tr>
            </Show>

            <Show when={!loading() && !error()}>
              <For each={txs()}>
                {(tx) => (
                  <tr>
                    <td>
                      <a href={`/app/tx/${tx.hash}`} class="tx-link">
                        {shortenHash(tx.hash)}
                      </a>
                    </td>
                    <td>
                      <a href={`/app/address/${tx.from}`} class="address-link">
                        {shortenAddress(tx.from)}
                      </a>
                    </td>
                    <td>
                      {tx.to ? (
                        <a href={`/app/address/${tx.to}`} class="address-link">
                          {shortenAddress(tx.to)}
                        </a>
                      ) : (
                        <span class="contract-create">Contract Create</span>
                      )}
                    </td>
                    <td class="method">{getMethodId(tx.input)}</td>
                    <td class="value">{formatEth(tx.value)} ETH</td>
                  </tr>
                )}
              </For>
            </Show>

            <Show when={!loading() && !error() && txs().length === 0}>
              <tr>
                <td colspan="5" class="empty">No transactions</td>
              </tr>
            </Show>
          </tbody>
        </table>
      </div>

      <style>{`
        .txs-table {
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
        .tx-link, .address-link {
          color: var(--color-primary);
        }
        .contract-create {
          color: var(--color-warning);
          font-size: 12px;
        }
        .method {
          color: var(--color-text-muted);
          font-size: 12px;
        }
        .value {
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
