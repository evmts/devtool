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
    <div class="tx-list-container">
      <div class="tx-list-header">
        <span class="card-title">Transactions</span>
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
            classList={{ active: filter() === 'in' }}
            onClick={() => setFilter('in')}
          >
            In
          </button>
          <button
            type="button"
            class="filter-btn"
            classList={{ active: filter() === 'out' }}
            onClick={() => setFilter('out')}
          >
            Out
          </button>
          <button
            type="button"
            class="filter-btn"
            classList={{ active: filter() === 'failed' }}
            onClick={() => setFilter('failed')}
          >
            Failed
          </button>
        </div>
      </div>

      <div class="table-container">
        <table class="table">
          <thead>
            <tr>
              <th>Tx Hash</th>
              <th>Method</th>
              <th>Direction</th>
              <th>From/To</th>
              <th style={{"text-align": "right"}}>Value (ETH)</th>
              <th style={{"text-align": "right"}}>Age</th>
            </tr>
          </thead>
          <tbody>
            <Show
              when={!isLoading && filteredTxs().length > 0}
              fallback={
                <tr>
                  <td colspan="6" class="text-center text-muted" style={{padding: '40px 20px'}}>
                    {isLoading ? 'Loading...' : 'No transactions found'}
                  </td>
                </tr>
              }
            >
              <For each={filteredTxs()}>
                {(tx) => {
                  const dir = getDirection(tx)
                  const counterparty = dir === 'in' ? tx.from : (tx.to ?? '(create)')
                  return (
                    <tr>
                      <td>
                        <a href={`/app/tx/${tx.hash}`} class="link d-flex align-items-center" style={{gap: '8px'}}>
                          <span class={`status-dot status-${tx.status}`} />
                          {shortenHash(tx.hash)}
                        </a>
                      </td>
                      <td>
                        <span class="method-badge">{tx.methodName ?? 'Transfer'}</span>
                      </td>
                      <td>
                        <span class={`dir-badge dir-${dir}`}>
                          {dir === 'in' ? 'IN' : dir === 'out' ? 'OUT' : 'SELF'}
                        </span>
                      </td>
                      <td class="text-muted" title={counterparty}>
                        {shortenAddress(counterparty)}
                      </td>
                      <td style={{"text-align": "right"}}>{formatValue(tx.value)}</td>
                      <td class="text-muted" style={{"text-align": "right"}}>{formatAge(tx.timestamp)}</td>
                    </tr>
                  )
                }}
              </For>
            </Show>
          </tbody>
        </table>
      </div>

      <Show when={hasMore && !isLoading}>
        <div style={{'padding': '16px', 'display': 'flex', 'justify-content': 'center'}}>
          <button type="button" class="btn" onClick={onLoadMore}>
            Load More
          </button>
        </div>
      </Show>
    </div>
  )
}
