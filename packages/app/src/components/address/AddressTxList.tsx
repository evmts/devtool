/**
 * Address transaction list - shows transactions for an address with filters.
 */

import { For, Show, createSignal, createMemo } from 'solid-js'
import { formatUnits } from 'viem'
import type { Address, Hash } from '@devtool/shared'

interface Transaction {
  hash: Hash
  blockNumber: bigint
  from: Address
  to?: Address
  value: bigint
  methodName?: string
  status: 'success' | 'revert' | 'error'
  timestamp: Date
}

interface AddressTxListProps {
  address: Address
  transactions: Transaction[]
  isLoading?: boolean
  hasMore?: boolean
  onLoadMore?: () => void
}

type FilterType = 'all' | 'in' | 'out' | 'failed'

export default function AddressTxList(props: AddressTxListProps) {
  const { address, transactions, isLoading, hasMore, onLoadMore } = props
  const [filter, setFilter] = createSignal<FilterType>('all')

  const filteredTxs = createMemo(() => {
    const f = filter()
    return transactions.filter((tx) => {
      if (f === 'all') return true
      if (f === 'in') return tx.to?.toLowerCase() === address.toLowerCase()
      if (f === 'out') return tx.from.toLowerCase() === address.toLowerCase()
      if (f === 'failed') return tx.status !== 'success'
      return true
    })
  })

  function formatValue(wei: bigint): string {
    if (wei === 0n) return '0'
    const ethStr = formatUnits(wei, 18)
    // Parse without losing precision for large values
    let [intPart, decPart = ''] = ethStr.split('.')
    if (intPart === '0' && (!decPart || decPart.slice(0, 4) === '0000')) {
      return '< 0.0001'
    }
    // Round to 4 decimal places (string-based to avoid precision loss)
    const DECIMALS = 4
    if (decPart.length > DECIMALS) {
      const roundDigit = parseInt(decPart[DECIMALS], 10)
      let truncated = decPart.slice(0, DECIMALS)
      if (roundDigit >= 5) {
        // Increment the decimal portion
        let decNum = parseInt(truncated.padEnd(DECIMALS, '0'), 10) + 1
        if (decNum >= 10000) {
          // Carry into integer part
          decNum = 0
          intPart = (BigInt(intPart) + 1n).toString()
        }
        truncated = decNum.toString().padStart(DECIMALS, '0')
      }
      decPart = truncated
    }
    return `${intPart}.${decPart.padEnd(DECIMALS, '0')}`
  }

  function formatAge(date: Date): string {
    const now = Date.now()
    const diff = now - date.getTime()
    const seconds = Math.floor(diff / 1000)
    if (seconds < 60) return `${seconds}s ago`
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    return `${days}d ago`
  }

  function shortenHash(hash: string): string {
    return `${hash.slice(0, 10)}...${hash.slice(-6)}`
  }

  function shortenAddress(addr: string): string {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }

  function getDirection(tx: Transaction): 'in' | 'out' | 'self' {
    const fromLower = tx.from.toLowerCase()
    const toLower = tx.to?.toLowerCase()
    const addrLower = address.toLowerCase()
    if (fromLower === addrLower && toLower === addrLower) return 'self'
    if (fromLower === addrLower) return 'out'
    return 'in'
  }

  return (
    <div class="tx-list">
      <div class="list-header">
        <span class="list-title">Transactions</span>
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
            class={`filter-btn ${filter() === 'in' ? 'active' : ''}`}
            onClick={() => setFilter('in')}
          >
            In
          </button>
          <button
            type="button"
            class={`filter-btn ${filter() === 'out' ? 'active' : ''}`}
            onClick={() => setFilter('out')}
          >
            Out
          </button>
          <button
            type="button"
            class={`filter-btn ${filter() === 'failed' ? 'active' : ''}`}
            onClick={() => setFilter('failed')}
          >
            Failed
          </button>
        </div>
      </div>

      <div class="tx-table">
        <div class="table-header">
          <span class="col-hash">Tx Hash</span>
          <span class="col-method">Method</span>
          <span class="col-dir">Direction</span>
          <span class="col-from">From/To</span>
          <span class="col-value">Value (ETH)</span>
          <span class="col-age">Age</span>
        </div>

        <Show
          when={!isLoading && filteredTxs().length > 0}
          fallback={
            <div class="empty-state">
              {isLoading ? 'Loading...' : 'No transactions found'}
            </div>
          }
        >
          <For each={filteredTxs()}>
            {(tx) => {
              const dir = getDirection(tx)
              const counterparty = dir === 'in' ? tx.from : (tx.to ?? '(create)')
              return (
                <a href={`/app/tx/${tx.hash}`} class="tx-row">
                  <span class="col-hash">
                    <span class={`status-dot status-${tx.status}`} />
                    {shortenHash(tx.hash)}
                  </span>
                  <span class="col-method">
                    <span class="method-badge">{tx.methodName ?? 'Transfer'}</span>
                  </span>
                  <span class="col-dir">
                    <span class={`dir-badge dir-${dir}`}>
                      {dir === 'in' ? 'IN' : dir === 'out' ? 'OUT' : 'SELF'}
                    </span>
                  </span>
                  <span class="col-from" title={counterparty}>
                    {shortenAddress(counterparty)}
                  </span>
                  <span class="col-value">{formatValue(tx.value)}</span>
                  <span class="col-age">{formatAge(tx.timestamp)}</span>
                </a>
              )
            }}
          </For>
        </Show>
      </div>

      <Show when={hasMore && !isLoading}>
        <div class="load-more">
          <button type="button" class="load-more-btn" onClick={onLoadMore}>
            Load More
          </button>
        </div>
      </Show>

      <style>{`
        .tx-list {
          padding: 16px 24px;
        }

        .list-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }

        .list-title {
          font-size: 14px;
          font-weight: 600;
        }

        .filter-group {
          display: flex;
          gap: 4px;
        }

        .filter-btn {
          padding: 4px 12px;
          background: transparent;
          border: 1px solid var(--color-border);
          border-radius: 4px;
          font-size: 12px;
          color: var(--color-text-muted);
          cursor: pointer;
        }

        .filter-btn:hover {
          border-color: var(--color-text-muted);
        }

        .filter-btn.active {
          background: var(--color-primary);
          border-color: var(--color-primary);
          color: white;
        }

        .tx-table {
          border: 1px solid var(--color-border);
          border-radius: 8px;
          overflow: hidden;
        }

        .table-header {
          display: grid;
          grid-template-columns: 140px 100px 70px 1fr 100px 80px;
          gap: 8px;
          padding: 10px 16px;
          background: var(--color-bg);
          border-bottom: 1px solid var(--color-border);
          font-size: 11px;
          color: var(--color-text-muted);
          text-transform: uppercase;
        }

        .tx-row {
          display: grid;
          grid-template-columns: 140px 100px 70px 1fr 100px 80px;
          gap: 8px;
          padding: 12px 16px;
          border-bottom: 1px solid var(--color-border);
          font-size: 13px;
          text-decoration: none;
          color: var(--color-text);
        }

        .tx-row:last-child {
          border-bottom: none;
        }

        .tx-row:hover {
          background: var(--color-bg-elevated);
        }

        .col-hash {
          display: flex;
          align-items: center;
          gap: 6px;
          font-family: var(--font-mono);
          color: var(--color-primary);
        }

        .status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
        }

        .status-success { background: #10b981; }
        .status-revert { background: #ef4444; }
        .status-error { background: #f59e0b; }

        .method-badge {
          padding: 2px 6px;
          background: var(--color-bg-elevated);
          border-radius: 3px;
          font-size: 11px;
        }

        .dir-badge {
          padding: 2px 6px;
          border-radius: 3px;
          font-size: 10px;
          font-weight: 600;
        }

        .dir-in {
          background: rgba(16, 185, 129, 0.15);
          color: #10b981;
        }

        .dir-out {
          background: rgba(239, 68, 68, 0.15);
          color: #ef4444;
        }

        .dir-self {
          background: rgba(59, 130, 246, 0.15);
          color: #3b82f6;
        }

        .col-from {
          font-family: var(--font-mono);
          color: var(--color-text-muted);
        }

        .col-value {
          font-family: var(--font-mono);
          text-align: right;
        }

        .col-age {
          color: var(--color-text-muted);
          text-align: right;
        }

        .empty-state {
          padding: 40px 20px;
          text-align: center;
          color: var(--color-text-muted);
        }

        .load-more {
          display: flex;
          justify-content: center;
          padding: 16px;
        }

        .load-more-btn {
          padding: 8px 24px;
          background: var(--color-bg-elevated);
          border: 1px solid var(--color-border);
          border-radius: 6px;
          font-size: 13px;
          cursor: pointer;
        }

        .load-more-btn:hover {
          border-color: var(--color-text-muted);
        }

        @media (max-width: 768px) {
          .table-header {
            display: none;
          }

          .tx-row {
            grid-template-columns: 1fr 1fr;
            grid-template-rows: auto auto auto;
          }
        }
      `}</style>
    </div>
  )
}
