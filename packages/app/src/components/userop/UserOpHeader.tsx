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
    <div class="userop-header">
      <div class="header-main">
        <div class="hash-row">
          <span class="hash-label">UserOperation</span>
          <span class="hash-value" title={info.hash}>
            {shortenHash(info.hash)}
          </span>
          <button type="button" class="copy-btn" onClick={copyHash} title="Copy hash">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          </button>
          <span class={`status-badge ${badge().class}`}>{badge().label}</span>
        </div>

        <div class="links-row">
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

      <style>{`
        .userop-header {
          padding: 20px 24px;
          background: var(--color-bg-panel);
          border-bottom: 1px solid var(--color-border);
        }

        .header-main {
          margin-bottom: 16px;
        }

        .hash-row {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 12px;
        }

        .hash-label {
          font-size: 12px;
          color: var(--color-text-muted);
        }

        .hash-value {
          font-family: var(--font-mono);
          font-size: 16px;
          font-weight: 600;
          color: var(--color-text);
        }

        .copy-btn {
          display: flex;
          align-items: center;
          padding: 4px;
          background: transparent;
          border: none;
          color: var(--color-text-muted);
          cursor: pointer;
        }

        .copy-btn:hover {
          color: var(--color-primary);
        }

        .status-badge {
          padding: 4px 10px;
          border-radius: 12px;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .badge-success {
          background: rgba(16, 185, 129, 0.15);
          color: #10b981;
        }

        .badge-error {
          background: rgba(239, 68, 68, 0.15);
          color: #ef4444;
        }

        .badge-warning {
          background: rgba(245, 158, 11, 0.15);
          color: #f59e0b;
        }

        .badge-pending {
          background: rgba(59, 130, 246, 0.15);
          color: #3b82f6;
        }

        .links-row {
          display: flex;
          gap: 24px;
          flex-wrap: wrap;
        }

        .link {
          display: flex;
          gap: 6px;
          text-decoration: none;
          font-size: 13px;
        }

        .link-label {
          color: var(--color-text-muted);
        }

        .link-value {
          font-family: var(--font-mono);
          color: var(--color-primary);
        }

        .link:hover .link-value {
          text-decoration: underline;
        }

        .header-stats {
          display: flex;
          gap: 32px;
          flex-wrap: wrap;
        }

        .stat {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .stat-label {
          font-size: 11px;
          color: var(--color-text-muted);
          text-transform: uppercase;
        }

        .stat-value {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-text);
          font-family: var(--font-mono);
          text-decoration: none;
        }

        .stat-value.link {
          color: var(--color-primary);
        }

        .stat-value.link:hover {
          text-decoration: underline;
        }
      `}</style>
    </div>
  )
}
