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
    <div class="card">
      <Show when={loading()}>
        <div class="text-center text-muted p-5">Loading block...</div>
      </Show>

      <Show when={error()}>
        <div class="text-center color-error p-5">{error()}</div>
      </Show>

      <Show when={!loading() && !error() && block()}>
        {(b) => (
          <>
            <div class="card-header">
              <h1>Block #{b().number.toLocaleString()}</h1>
              <div class="d-flex align-items-center" style={{gap: '8px'}}>
                <span class="font-mono text-muted" title={b().hash}>{shortenHash(b().hash, 10)}</span>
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

            <div class="dl-grid">
              <div class="dl-item">
                <span class="dl-label">Timestamp</span>
                <span class="dl-value">{new Date(b().timestamp * 1000).toLocaleString()}</span>
                <span class="dl-secondary">{formatAge(b().timestamp)}</span>
              </div>

              <Show when={b().parentHash}>
                <div class="dl-item">
                  <span class="dl-label">Parent Hash</span>
                  <a href={`/app/block/${b().number - 1}`} class="dl-value link">
                    {shortenHash(b().parentHash!, 10)}
                  </a>
                </div>
              </Show>

              <div class="dl-item">
                <span class="dl-label">Transactions</span>
                <span class="dl-value">{b().txCount.toLocaleString()}</span>
              </div>

              <div class="dl-item">
                <span class="dl-label">Gas Used</span>
                <span class="dl-value">{b().gasUsed.toLocaleString()}</span>
                <span class="dl-secondary">{formatGasPercent(b().gasUsed, b().gasLimit)}</span>
              </div>

              <div class="dl-item">
                <span class="dl-label">Gas Limit</span>
                <span class="dl-value">{b().gasLimit.toLocaleString()}</span>
              </div>

              <Show when={b().baseFeePerGas !== null}>
                <div class="dl-item">
                  <span class="dl-label">Base Fee</span>
                  <span class="dl-value">{(Number(b().baseFeePerGas) / 1e9).toFixed(2)} Gwei</span>
                </div>
              </Show>

              <Show when={b().miner}>
                <div class="dl-item">
                  <span class="dl-label">Fee Recipient</span>
                  <a href={`/app/address/${b().miner}`} class="dl-value link">
                    {shortenHash(b().miner!, 8)}
                  </a>
                </div>
              </Show>
            </div>
          </>
        )}
      </Show>
    </div>
  )
}
