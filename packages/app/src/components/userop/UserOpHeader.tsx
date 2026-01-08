/**
 * UserOperation header component - shows UserOp info, status, and links.
 */

import { Show } from 'solid-js'
import type { Hash, Address } from '@devtool/shared'

interface UserOpInfo {
  hash: Hash
  status: 'pending' | 'included' | 'failed' | 'dropped'
  sender: Address
  bundlerTxHash?: Hash
  entryPoint: Address
  nonce: bigint
  timestamp?: Date
  blockNumber?: bigint
}

interface UserOpHeaderProps {
  info: UserOpInfo
  isLoading?: boolean
}

export default function UserOpHeader(props: UserOpHeaderProps) {
  const { info, isLoading } = props

  function shortenHash(hash: string): string {
    return `${hash.slice(0, 10)}...${hash.slice(-8)}`
  }

  function copyHash() {
    navigator.clipboard.writeText(info.hash)
  }

  function getStatusBadge(): { label: string; class: string } {
    switch (info.status) {
      case 'included':
        return { label: 'Included', class: 'badge-success' }
      case 'failed':
        return { label: 'Failed', class: 'badge-error' }
      case 'dropped':
        return { label: 'Dropped', class: 'badge-warning' }
      case 'pending':
      default:
        return { label: 'Pending', class: 'badge-pending' }
    }
  }

  function formatAge(date?: Date): string {
    if (!date) return '-'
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

  const badge = () => getStatusBadge()

  return (
    <div class="address-header">
      <div class="mb-4">
        <div class="address-row" style={{'margin-bottom': '12px'}}>
          <span class="text-muted" style={{'font-size': '14px'}}>UserOperation</span>
          <h1 class="address-value" title={info.hash}>
            {shortenHash(info.hash)}
          </h1>
          <button type="button" class="copy-btn" onClick={copyHash} title="Copy hash">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          </button>
          <span class={`badge ${badge().class}`}>{badge().label}</span>
        </div>

        <div class="userop-header-links">
          <Show when={info.bundlerTxHash}>
            <a href={`/app/tx/${info.bundlerTxHash}`} class="link">
              <span class="link-label">Bundler Tx:</span>
              <span class="link-value">{shortenHash(info.bundlerTxHash!)}</span>
            </a>
          </Show>
          <a href={`/app/address/${info.sender}`} class="link">
            <span class="link-label">Smart Account:</span>
            <span class="link-value">{shortenHash(info.sender)}</span>
          </a>
          <a href={`/app/contract/${info.entryPoint}`} class="link">
            <span class="link-label">EntryPoint:</span>
            <span class="link-value">{shortenHash(info.entryPoint)}</span>
          </a>
        </div>
      </div>

      <div class="header-stats">
        <div class="stat">
          <span class="stat-label">Nonce</span>
          <span class="stat-value">{isLoading ? '...' : info.nonce.toString()}</span>
        </div>
        <Show when={info.blockNumber}>
          <div class="stat">
            <span class="stat-label">Block</span>
            <a href={`/app/block/${info.blockNumber}`} class="stat-value link">
              {info.blockNumber!.toString()}
            </a>
          </div>
        </Show>
        <Show when={info.timestamp}>
          <div class="stat">
            <span class="stat-label">Age</span>
            <span class="stat-value">{formatAge(info.timestamp)}</span>
          </div>
        </Show>
      </div>
    </div>
  )
}
