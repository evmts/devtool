/**
 * Bundler transaction link component - displays link to the bundler tx.
 */

import { Show } from 'solid-js'
import type { Hash } from '@devtool/shared'

interface BundlerTxLinkProps {
  txHash?: Hash
  bundlerAddress?: string
  bundlerName?: string
}

export default function BundlerTxLink(props: BundlerTxLinkProps) {
  function shortenHash(hash: string): string {
    return `${hash.slice(0, 10)}...${hash.slice(-8)}`
  }

  return (
    <Show when={props.txHash}>
      <div class="bundler-tx-link-container">
        <div class="bundler-tx-link-header">
          <span class="bundler-tx-link-title">Bundler Transaction</span>
          <Show when={props.bundlerName}>
            <span class="bundler-tx-link-name">{props.bundlerName}</span>
          </Show>
        </div>

        <a href={`/app/tx/${props.txHash}`} class="bundler-tx-link">
          <span class="tx-hash">{shortenHash(props.txHash!)}</span>
          <span class="text-muted">→</span>
        </a>

        <div class="bundler-tx-link-actions">
          <a href={`/app/tx/${props.txHash}/debug`} class="link font-sm">
            Debug
          </a>
          <Show when={props.bundlerAddress}>
            <a href={`/app/address/${props.bundlerAddress}`} class="link font-sm">
              View Bundler
            </a>
          </Show>
        </div>
      </div>
    </Show>
  )
}
