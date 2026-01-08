/**
 * Service Worker sync loop for long-poll block stream.
 * Maintains cursor state and updates epochs on write sets.
 */

import {
  getCursor,
  setCursor,
  setHead,
  setEpochs,
  resetState,
} from './state.js'

type Address = `0x${string}`
type Hex = `0x${string}`

/** Wire format types from server */
interface BlockSummaryWire {
  readonly number: number
  readonly hash: Hex
  readonly parentHash: Hex
  readonly timestamp: number
  readonly txCount: number
  readonly gasUsed: Hex
  readonly gasLimit: Hex
}

interface WriteSetWire {
  readonly block: number
  readonly addresses: readonly Hex[]
}

interface SyncResponseWire {
  readonly head: number
  readonly reset?: boolean
  readonly blocks?: readonly BlockSummaryWire[]
  readonly writes?: readonly WriteSetWire[]
}

/** Event emitter for sync updates */
type SyncEventType = 'block' | 'reset' | 'error'
type SyncEventHandler = (data: unknown) => void

const handlers: Map<SyncEventType, Set<SyncEventHandler>> = new Map()

export function onSyncEvent(type: SyncEventType, handler: SyncEventHandler): () => void {
  let set = handlers.get(type)
  if (!set) {
    set = new Set()
    handlers.set(type, set)
  }
  set.add(handler)
  return () => set.delete(handler)
}

function emitSyncEvent(type: SyncEventType, data: unknown): void {
  const set = handlers.get(type)
  if (set) {
    for (const handler of set) {
      try {
        handler(data)
      } catch {
        // Ignore handler errors
      }
    }
  }
}

// Sync loop state
let running = false
let abortController: AbortController | null = null
let retryDelay = 1000
const MAX_RETRY_DELAY = 30000

/** Get auth token from message port or bootstrap */
let authToken: string | null = null

export function setAuthToken(token: string | null): void {
  authToken = token
}

/** Start the sync loop */
export async function startSyncLoop(): Promise<void> {
  if (running) return
  running = true
  retryDelay = 1000

  // Initial cursor - start from 0 if not set
  let cursor = await getCursor() ?? 0

  while (running) {
    abortController = new AbortController()

    try {
      const response = await fetchSync(cursor, abortController.signal)

      // Check if stopped during fetch
      if (!running) break

      if (!response) {
        // Aborted or error - check running before delay
        if (!running) break
        await delay(retryDelay)
        retryDelay = Math.min(retryDelay * 2, MAX_RETRY_DELAY)
        continue
      }

      // Reset retry on success
      retryDelay = 1000

      // Handle reset
      if (response.reset) {
        await handleReset(response.head)
        cursor = response.head
        continue
      }

      // Process blocks and write sets
      if (response.blocks?.length) {
        await processBlocks(response.blocks)
      }

      if (response.writes?.length) {
        await processWriteSets(response.writes)
      }

      // Update cursor and head
      if (response.head > cursor) {
        await setCursor(response.head)
        await setHead(response.head)
        cursor = response.head
      }
    } catch (err) {
      emitSyncEvent('error', err)
      // Check running before delay
      if (!running) break
      await delay(retryDelay)
      retryDelay = Math.min(retryDelay * 2, MAX_RETRY_DELAY)
    }
  }
}

/** Stop the sync loop */
export function stopSyncLoop(): void {
  running = false
  abortController?.abort()
  abortController = null
}

/** Fetch sync updates from server */
async function fetchSync(
  cursor: number,
  signal: AbortSignal
): Promise<SyncResponseWire | null> {
  const headers: HeadersInit = {
    'Accept': 'application/json',
  }

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`
  }

  try {
    const res = await fetch(`/sync/blocks?cursor=${cursor}`, {
      method: 'GET',
      headers,
      signal,
    })

    // Handle 401 - token refresh needed
    if (res.status === 401) {
      emitSyncEvent('error', { type: 'auth', status: 401 })
      return null
    }

    if (!res.ok) {
      throw new Error(`Sync failed: ${res.status}`)
    }

    return await res.json() as SyncResponseWire
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      return null
    }
    throw err
  }
}

/** Handle reset signal - clear all state */
async function handleReset(head: number): Promise<void> {
  await resetState()
  await setCursor(head)
  await setHead(head)
  emitSyncEvent('reset', { head })
}

/** Process new blocks */
async function processBlocks(blocks: readonly BlockSummaryWire[]): Promise<void> {
  for (const block of blocks) {
    emitSyncEvent('block', {
      number: block.number,
      hash: block.hash,
      timestamp: block.timestamp,
      txCount: block.txCount,
    })
  }
}

/** Process write sets - update epochs for changed addresses */
async function processWriteSets(writes: readonly WriteSetWire[]): Promise<void> {
  const epochUpdates: Array<{ address: Address; block: number }> = []

  for (const writeSet of writes) {
    for (const addr of writeSet.addresses) {
      epochUpdates.push({
        address: addr.toLowerCase() as Address,
        block: writeSet.block,
      })
    }
  }

  if (epochUpdates.length > 0) {
    await setEpochs(epochUpdates)
  }
}

/** Helper for delays */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/** Get current sync status */
export async function getSyncStatus(): Promise<{
  cursor: number | null
  running: boolean
}> {
  return {
    cursor: await getCursor(),
    running,
  }
}
