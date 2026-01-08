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
      <div class="bundler-tx-link">
        <div class="link-header">
          <span class="link-title">Bundler Transaction</span>
          <Show when={props.bundlerName}>
            <span class="bundler-name">{props.bundlerName}</span>
          </Show>
        </div>

        <a href={`/app/tx/${props.txHash}`} class="tx-link">
          <span class="tx-hash">{shortenHash(props.txHash!)}</span>
          <span class="arrow">→</span>
        </a>

        <div class="link-actions">
          <a href={`/app/tx/${props.txHash}/debug`} class="action">
            Debug
          </a>
          <Show when={props.bundlerAddress}>
            <a href={`/app/address/${props.bundlerAddress}`} class="action">
              View Bundler
            </a>
          </Show>
        </div>

        <style>{`
          .bundler-tx-link {
            padding: 16px;
            background: var(--color-bg-panel);
            border: 1px solid var(--color-border);
            border-radius: 8px;
          }

          .link-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 8px;
          }

          .link-title {
            font-size: 11px;
            color: var(--color-text-muted);
            text-transform: uppercase;
          }

          .bundler-name {
            font-size: 11px;
            padding: 2px 6px;
            background: var(--color-bg-elevated);
            border-radius: 4px;
            color: var(--color-text-muted);
          }

          .tx-link {
            display: flex;
            align-items: center;
            gap: 8px;
            text-decoration: none;
            margin-bottom: 12px;
          }

          .tx-hash {
            font-family: var(--font-mono);
            font-size: 14px;
            color: var(--color-primary);
          }

          .tx-link:hover .tx-hash {
            text-decoration: underline;
          }

          .arrow {
            color: var(--color-text-muted);
          }

          .link-actions {
            display: flex;
            gap: 16px;
          }

          .action {
            font-size: 12px;
            color: var(--color-primary);
            text-decoration: none;
          }

          .action:hover {
            text-decoration: underline;
          }
        `}</style>
      </div>
    </Show>
  )
}
