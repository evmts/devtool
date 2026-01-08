/**
 * Address header component - shows address info, balance, and type badge.
 */

import { Show } from 'solid-js'
import { formatUnits } from 'viem'
import type { Address as AddressType } from '@devtool/shared'

interface AddressInfo {
  address: AddressType
  balance: bigint
  nonce: bigint
  isContract: boolean
  isSmartAccount?: boolean
  contractName?: string
  firstSeen?: Date
  lastSeen?: Date
}

interface AddressHeaderProps {
  info: AddressInfo
  isLoading?: boolean
}

export default function AddressHeader(props: AddressHeaderProps) {
  const { info, isLoading } = props

  function formatBalance(wei: bigint): string {
    if (wei === 0n) return '0 ETH'
    const ethStr = formatUnits(wei, 18)
    // Parse without losing precision for large values
    let [intPart, decPart = ''] = ethStr.split('.')
    if (intPart === '0' && (!decPart || decPart.slice(0, 4) === '0000')) {
      return '< 0.0001 ETH'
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
    return `${intPart}.${decPart.padEnd(DECIMALS, '0')} ETH`
  }

  function shortenAddress(addr: string): string {
    return `${addr.slice(0, 10)}...${addr.slice(-8)}`
  }

  function copyAddress() {
    navigator.clipboard.writeText(info.address)
  }

  function getTypeBadge(): { label: string; class: string } {
    if (info.isSmartAccount) return { label: 'Smart Account', class: 'badge-smart-account' }
    if (info.isContract) return { label: 'Contract', class: 'badge-contract' }
    return { label: 'EOA', class: 'badge-eoa' }
  }

  const badge = () => getTypeBadge()

  return (
    <div class="address-header">
      <div class="header-main">
        <div class="address-row">
          <span class="address-value" title={info.address}>
            {shortenAddress(info.address)}
          </span>
          <button type="button" class="copy-btn" onClick={copyAddress} title="Copy address">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          </button>
          <span class={`type-badge ${badge().class}`}>{badge().label}</span>
        </div>

        <Show when={info.contractName}>
          <div class="contract-name">{info.contractName}</div>
        </Show>
      </div>

      <div class="header-stats">
        <div class="stat">
          <span class="stat-label">Balance</span>
          <span class="stat-value">{isLoading ? '...' : formatBalance(info.balance)}</span>
        </div>
        <div class="stat">
          <span class="stat-label">Nonce</span>
          <span class="stat-value">{isLoading ? '...' : info.nonce.toString()}</span>
        </div>
        <Show when={info.isContract}>
          <div class="stat">
            <a href={`/app/contract/${info.address}`} class="contract-link">
              View Contract
            </a>
          </div>
        </Show>
        <Show when={info.isSmartAccount}>
          <div class="stat">
            <a href={`/app/address/${info.address}?tab=userops`} class="userops-link">
              View UserOps
            </a>
          </div>
        </Show>
      </div>

      <style>{`
        .address-header {
          padding: 20px 24px;
          background: var(--color-bg-panel);
          border-bottom: 1px solid var(--color-border);
        }

        .header-main {
          margin-bottom: 16px;
        }

        .address-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .address-value {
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

        .type-badge {
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .badge-eoa {
          background: rgba(59, 130, 246, 0.15);
          color: #3b82f6;
        }

        .badge-contract {
          background: rgba(139, 92, 246, 0.15);
          color: #8b5cf6;
        }

        .badge-smart-account {
          background: rgba(16, 185, 129, 0.15);
          color: #10b981;
        }

        .contract-name {
          margin-top: 4px;
          font-size: 14px;
          color: var(--color-text-muted);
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
        }

        .contract-link,
        .userops-link {
          color: var(--color-primary);
          font-size: 13px;
          text-decoration: none;
        }

        .contract-link:hover,
        .userops-link:hover {
          text-decoration: underline;
        }
      `}</style>
    </div>
  )
}
