import { createSignal, createEffect, For, Show, onCleanup } from 'solid-js'
import type { Block } from '../lib/api.js'
import { fetchBlocks, formatAge, formatGasPercent } from '../lib/api.js'

export default function BlocksPageContent() {
  const [blocks, setBlocks] = createSignal<Block[]>([])
  const [loading, setLoading] = createSignal(true)
  const [error, setError] = createSignal<string | null>(null)
  const [next, setNext] = createSignal<string | undefined>()
  const [prev, setPrev] = createSignal<string | undefined>()

  let requestId = 0

  async function load(cursor: string | undefined, reqId: number) {
    setLoading(true)
    setError(null)

    try {
      const res = await fetchBlocks(cursor)
      if (reqId !== requestId) return // stale
      if (res.error) {
        setError(res.error)
      } else if (res.data) {
        setBlocks(res.data.blocks)
        setNext(res.data.next)
        setPrev(res.data.prev)
      }
    } catch (err) {
      if (reqId !== requestId) return // stale
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      if (reqId === requestId) {
        setLoading(false)
      }
    }
  }

  createEffect(() => {
    const reqId = ++requestId
    load(undefined, reqId)

    onCleanup(() => {
      requestId++ // invalidate any in-flight request on unmount
    })
  })

  function handleRefresh() {
    const reqId = ++requestId
    load(undefined, reqId)
  }

  function handleNext() {
    const reqId = ++requestId
    load(next(), reqId)
  }

  function handlePrev() {
    const reqId = ++requestId
    load(prev(), reqId)
  }

  return (
    <div>
      <header class="page-header">
        <h1>Blocks</h1>
        <p class="subtitle">Latest blocks on Base</p>
      </header>

      <div class="d-flex align-items-center justify-content-end mb-4">
        <button
          type="button"
          class="btn"
          disabled={!prev()}
          onClick={handlePrev}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Prev
        </button>
        <button
          type="button"
          class="btn"
          disabled={!next()}
          onClick={handleNext}
        >
          Next
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>

      <div class="table-wrapper">
        <div class="table-container">
          <table class="table">
            <thead>
              <tr>
                <th>Block</th>
                <th>Age</th>
                <th>Txs</th>
                <th>Gas Used</th>
              </tr>
            </thead>
            <tbody>
              <Show when={loading()}>
                <tr>
                  <td colspan="4" class="text-center text-muted">Loading...</td>
                </tr>
              </Show>

              <Show when={!loading() && error()}>
                <tr>
                  <td colspan="4" class="text-center color-error">{error()}</td>
                </tr>
              </Show>

              <Show when={!loading() && !error() && blocks().length > 0}>
                <For each={blocks()}>
                  {(block) => (
                    <tr>
                      <td>
                        <a href={`/app/block/${block.number}`} class="link">
                          {block.number.toLocaleString()}
                        </a>
                      </td>
                      <td class="text-muted">{formatAge(block.timestamp)}</td>
                      <td class="text-muted">{block.txCount}</td>
                      <td class="text-muted">
                        {formatGasPercent(block.gasUsed, block.gasLimit)}
                      </td>
                    </tr>
                  )}
                </For>
              </Show>

              <Show when={!loading() && !error() && blocks().length === 0}>
                <tr>
                  <td colspan="4" class="text-center text-muted">
                    No blocks yet
                  </td>
                </tr>
              </Show>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
