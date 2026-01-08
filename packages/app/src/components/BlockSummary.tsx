import { createSignal, createEffect, Show, onCleanup } from 'solid-js'
import type { Block } from '../lib/api.js'
import { fetchBlock, formatAge, formatGasPercent, shortenHash } from '../lib/api.js'

interface Props {
  /** Block number to display */
  blockNumber: number
}

export default function BlockSummary(props: Props) {
  const [block, setBlock] = createSignal<Block | null>(null)
  const [loading, setLoading] = createSignal(true)
  const [error, setError] = createSignal<string | null>(null)
  const [copied, setCopied] = createSignal(false)

  let requestId = 0
  let copiedTimeout: ReturnType<typeof setTimeout> | null = null

  onCleanup(() => {
    if (copiedTimeout) clearTimeout(copiedTimeout)
  })

  createEffect(() => {
    const currentRequest = ++requestId
    const blockNum = props.blockNumber

    setLoading(true)
    setError(null)

    fetchBlock(blockNum)
      .then((res) => {
        if (currentRequest !== requestId) return // stale
        if (res.error) {
          setError(res.error)
        } else if (res.data) {
          setBlock(res.data)
        }
      })
      .catch((err) => {
        if (currentRequest !== requestId) return // stale
        setError(err instanceof Error ? err.message : 'Unknown error')
      })
      .finally(() => {
        if (currentRequest !== requestId) return // stale
        setLoading(false)
      })
  })

  async function copyHash() {
    const b = block()
    if (!b) return
    try {
      await navigator.clipboard.writeText(b.hash)
      setCopied(true)
      if (copiedTimeout) clearTimeout(copiedTimeout)
      copiedTimeout = setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard not available
    }
  }

  return (
    <div class="block-summary">
      <Show when={loading()}>
        <div class="loading">Loading block...</div>
      </Show>

      <Show when={error()}>
        <div class="error">{error()}</div>
      </Show>

      <Show when={!loading() && !error() && block()}>
        {(b) => (
          <>
            <div class="header">
              <h1>Block #{b().number.toLocaleString()}</h1>
              <div class="hash-row">
                <span class="hash" title={b().hash}>{shortenHash(b().hash, 10)}</span>
                <button type="button" class="copy-btn" onClick={copyHash} title={copied() ? 'Copied!' : 'Copy hash'}>
                  <Show when={copied()} fallback={
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                    </svg>
                  }>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-success)" stroke-width="2">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </Show>
                </button>
              </div>
            </div>

            <div class="overview">
              <div class="stat">
                <span class="label">Timestamp</span>
                <span class="value">{new Date(b().timestamp * 1000).toLocaleString()}</span>
                <span class="secondary">{formatAge(b().timestamp)}</span>
              </div>

              <Show when={b().parentHash}>
                <div class="stat">
                  <span class="label">Parent Hash</span>
                  <a href={`/app/block/${b().number - 1}`} class="value link">
                    {shortenHash(b().parentHash!, 10)}
                  </a>
                </div>
              </Show>

              <div class="stat">
                <span class="label">Transactions</span>
                <span class="value">{b().txCount.toLocaleString()}</span>
              </div>

              <div class="stat">
                <span class="label">Gas Used</span>
                <span class="value">{b().gasUsed.toLocaleString()}</span>
                <span class="secondary">{formatGasPercent(b().gasUsed, b().gasLimit)}</span>
              </div>

              <div class="stat">
                <span class="label">Gas Limit</span>
                <span class="value">{b().gasLimit.toLocaleString()}</span>
              </div>

              <Show when={b().baseFeePerGas !== null}>
                <div class="stat">
                  <span class="label">Base Fee</span>
                  <span class="value">{(Number(b().baseFeePerGas) / 1e9).toFixed(2)} Gwei</span>
                </div>
              </Show>

              <Show when={b().miner}>
                <div class="stat">
                  <span class="label">Fee Recipient</span>
                  <a href={`/app/address/${b().miner}`} class="value link">
                    {shortenHash(b().miner!, 8)}
                  </a>
                </div>
              </Show>
            </div>
          </>
        )}
      </Show>

      <style>{`
        .block-summary {
          background: var(--color-bg-elevated);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: 24px;
        }
        .loading, .error {
          text-align: center;
          padding: 40px;
          color: var(--color-text-muted);
        }
        .error {
          color: var(--color-error);
        }
        .header {
          margin-bottom: 24px;
          border-bottom: 1px solid var(--color-border);
          padding-bottom: 16px;
        }
        .header h1 {
          font-size: 24px;
          font-weight: 600;
          margin-bottom: 8px;
        }
        .hash-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .hash {
          font-family: var(--font-mono);
          font-size: 14px;
          color: var(--color-text-muted);
        }
        .copy-btn {
          background: transparent;
          border: none;
          color: var(--color-text-muted);
          cursor: pointer;
          padding: 4px;
          display: flex;
          align-items: center;
          border-radius: 4px;
        }
        .copy-btn:hover {
          background: var(--color-bg-panel);
          color: var(--color-text);
        }
        .overview {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
        }
        .stat {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .label {
          font-size: 12px;
          color: var(--color-text-muted);
          text-transform: uppercase;
        }
        .value {
          font-family: var(--font-mono);
          font-size: 14px;
        }
        .value.link {
          color: var(--color-primary);
        }
        .secondary {
          font-size: 12px;
          color: var(--color-text-muted);
        }
      `}</style>
    </div>
  )
}
