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
      <div class="address-row">
        <h1 class="address-value" title={info.address}>
          {info.contractName || shortenAddress(info.address)}
        </h1>
        <button type="button" class="copy-btn" onClick={copyAddress} title="Copy address">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        </button>
        <span class={`badge ${badge().class}`}>{badge().label}</span>
      </div>

      <Show when={info.contractName}>
        <div class="contract-name font-mono">{shortenAddress(info.address)}</div>
      </Show>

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
            <a href={`/app/contract/${info.address}`} class="link">
              View Contract
            </a>
          </div>
        </Show>
        <Show when={info.isSmartAccount}>
          <div class="stat">
            <a href={`/app/address/${info.address}?tab=userops`} class="link">
              View UserOps
            </a>
          </div>
        </Show>
      </div>
    </div>
  )
}
