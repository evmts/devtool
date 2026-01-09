/**
 * Block processor worker with Durable Object.
 * Polls Alchemy for new blocks, executes with Tevm, emits write-sets.
 * Based on ARCHITECTURE.md section 5.
 */

import type { Hex, BlockSummary, WriteSet, BlockSummaryWire } from '@devtool/shared'
import { asBlockNumber, asTimestamp, toHash } from '@devtool/shared'
import { getBlockNumber, getBlockByNumber, type RpcConfig, type BlockWithTxs } from './alchemy.js'
import { executeBlock, type ExecutorConfig } from './executor.js'
import { emptyWriteSet } from './write-set.js'

/** Environment bindings */
export interface Env {
  JSON_RPC_URL: string
  SYNC_WORKER_URL: string
  BLOCK_FEED: DurableObjectNamespace
}

/** Journal retention window (blocks) */
const JOURNAL_RETENTION = 256

/** Alarm interval (ms) - 2 seconds for Base's ~2s block time */
const ALARM_INTERVAL_MS = 2000

/** Max blocks to process per alarm */
const MAX_BLOCKS_PER_ALARM = 10

/**
 * Notify sync worker of new block.
 * POST /sync/block with block summary and addresses.
 * TODO: Add auth when sync worker implements authentication
 */
async function notifySyncBlock(
  syncUrl: string,
  block: BlockSummaryWire,
  addresses: readonly string[]
): Promise<void> {
  const url = `${syncUrl}/sync/block`
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ block, addresses }),
  })
  if (!resp.ok) {
    console.error(`Failed to notify sync worker: ${resp.status} ${await resp.text()}`)
  }
}

/**
 * Notify sync worker of reorg.
 * POST /sync/reorg with new head position.
 * TODO: Add auth when sync worker implements authentication
 */
async function notifySyncReorg(syncUrl: string, newHead: number): Promise<void> {
  const url = `${syncUrl}/sync/reorg`
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ newHead }),
  })
  if (!resp.ok) {
    console.error(`Failed to notify sync worker of reorg: ${resp.status} ${await resp.text()}`)
  }
}

/**
 * BlockFeedDO - Durable Object for block processing and sync.
 * Acts as leader for polling, stores journal, coordinates long-polls.
 */
export class BlockFeedDO implements DurableObject {
  private state: DurableObjectState
  private env: Env

  constructor(state: DurableObjectState, env: Env) {
    this.state = state
    this.env = env
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)

    switch (url.pathname) {
      case '/status':
        return this.handleStatus()
      case '/start':
        return this.handleStart()
      case '/stop':
        return this.handleStop()
      case '/head':
        return this.handleGetHead()
      case '/blocks':
        return this.handleGetBlocks(url)
      default:
        return new Response('Not found', { status: 404 })
    }
  }

  /** Alarm handler - triggered periodically to process blocks */
  async alarm(): Promise<void> {
    // Check if we should continue running (stop flag)
    const running = await this.state.storage.get<boolean>('running')
    if (running === false) {
      return // Don't reschedule if explicitly stopped
    }

    try {
      await this.processBlocks()
    } catch (e) {
      console.error('Alarm error:', e)
    }
    // Reschedule alarm
    await this.scheduleNextAlarm()
  }

  /** Get current status */
  private async handleStatus(): Promise<Response> {
    const processedHead = await this.state.storage.get<number>('processedHead')
    const reorgEpoch = await this.state.storage.get<number>('reorgEpoch')
    const running = await this.state.storage.getAlarm() !== null

    return Response.json({
      processedHead: processedHead ?? null,
      reorgEpoch: reorgEpoch ?? 0,
      running,
    })
  }

  /** Start processing */
  private async handleStart(): Promise<Response> {
    await this.state.storage.put('running', true)
    const existingAlarm = await this.state.storage.getAlarm()
    if (!existingAlarm) {
      await this.scheduleNextAlarm()
    }
    return Response.json({ started: true })
  }

  /** Stop processing */
  private async handleStop(): Promise<Response> {
    await this.state.storage.put('running', false)
    await this.state.storage.deleteAlarm()
    return Response.json({ stopped: true })
  }

  /** Get current processed head */
  private async handleGetHead(): Promise<Response> {
    const processedHead = await this.state.storage.get<number>('processedHead')
    return Response.json({ head: processedHead ?? null })
  }

  /** Get blocks since cursor */
  private async handleGetBlocks(url: URL): Promise<Response> {
    const cursor = parseInt(url.searchParams.get('cursor') ?? '0', 10)
    const processedHead = await this.state.storage.get<number>('processedHead') ?? 0
    const reorgEpoch = await this.state.storage.get<number>('reorgEpoch') ?? 0

    // Check if cursor is too old
    if (cursor < processedHead - JOURNAL_RETENTION) {
      return Response.json({
        head: processedHead,
        reset: true,
        reorgEpoch,
      })
    }

    // Get blocks from cursor+1 to processedHead
    const blocks: BlockSummary[] = []
    const writes: WriteSet[] = []

    for (let i = cursor + 1; i <= processedHead && i <= cursor + MAX_BLOCKS_PER_ALARM; i++) {
      const block = await this.state.storage.get<BlockSummary>(`block:${i}`)
      const writeSet = await this.state.storage.get<WriteSet>(`write:${i}`)
      if (block) blocks.push(block)
      if (writeSet) writes.push(writeSet)
    }

    return Response.json({
      head: processedHead,
      blocks,
      writes,
      reorgEpoch,
    })
  }

  /** Schedule next alarm */
  private async scheduleNextAlarm(): Promise<void> {
    await this.state.storage.setAlarm(Date.now() + ALARM_INTERVAL_MS)
  }

  /** Main block processing logic */
  private async processBlocks(): Promise<void> {
    const config: RpcConfig = { rpcUrl: this.env.JSON_RPC_URL }
    const executorConfig: ExecutorConfig = { rpcUrl: this.env.JSON_RPC_URL }

    // Get upstream head
    const upstreamHead = await getBlockNumber(config)

    // Get our processed head
    let processedHead = await this.state.storage.get<number>('processedHead')

    // Initialize if first run (clamp to 0 for genesis edge case)
    if (processedHead === undefined) {
      processedHead = Math.max(0, upstreamHead - 1)
      await this.state.storage.put('processedHead', processedHead)
      console.log(`Initialized processedHead to ${processedHead}`)
      return
    }

    // Nothing to process
    if (processedHead >= upstreamHead) {
      return
    }

    // Process blocks
    const blocksToProcess = Math.min(upstreamHead - processedHead, MAX_BLOCKS_PER_ALARM)
    let lastKnownHash = await this.state.storage.get<Hex>('lastBlockHash')

    for (let i = 0; i < blocksToProcess; i++) {
      const blockNum = processedHead + 1 + i
      const block = await getBlockByNumber(config, blockNum)

      if (!block) {
        console.warn(`Block ${blockNum} not found`)
        break
      }

      // Check for reorg via parent hash
      if (lastKnownHash && block.parentHash !== lastKnownHash) {
        console.warn(`Reorg detected at block ${blockNum}`)
        await this.handleReorg(blockNum)
        break
      }

      // Execute block
      const result = await executeBlock(executorConfig, block)

      // Store block summary
      const summary: BlockSummary = {
        number: asBlockNumber(block.number),
        hash: toHash(block.hash),
        parentHash: toHash(block.parentHash),
        timestamp: asTimestamp(block.timestamp),
        txCount: block.transactions.length,
        gasUsed: block.gasUsed,
        gasLimit: block.gasLimit,
      }

      await this.state.storage.put(`block:${blockNum}`, summary)
      await this.state.storage.put(`write:${blockNum}`, result.writeSet)

      // Notify sync worker with wire-format block
      const wireBlock: BlockSummaryWire = {
        number: blockNum,
        hash: summary.hash,
        parentHash: summary.parentHash,
        timestamp: summary.timestamp as number,
        txCount: summary.txCount,
        gasUsed: `0x${block.gasUsed.toString(16)}`,
        gasLimit: `0x${block.gasLimit.toString(16)}`,
      }
      await notifySyncBlock(this.env.SYNC_WORKER_URL, wireBlock, result.writeSet.addresses)

      // Update head
      lastKnownHash = block.hash
      await this.state.storage.put('processedHead', blockNum)
      await this.state.storage.put('lastBlockHash', lastKnownHash)

      // Clean up old journal entries
      const oldBlock = blockNum - JOURNAL_RETENTION - 1
      if (oldBlock > 0) {
        await this.state.storage.delete(`block:${oldBlock}`)
        await this.state.storage.delete(`write:${oldBlock}`)
      }

      console.log(`Processed block ${blockNum}, ${result.txCount} txs, ${result.writeSet.addresses.length} addresses`)
    }
  }

  /** Handle chain reorg */
  private async handleReorg(reorgBlock: number): Promise<void> {
    // Increment reorg epoch
    const reorgEpoch = (await this.state.storage.get<number>('reorgEpoch') ?? 0) + 1
    await this.state.storage.put('reorgEpoch', reorgEpoch)

    // Roll back to common ancestor
    // For MVP: just reset to before the reorg block
    const newHead = reorgBlock - 1
    await this.state.storage.put('processedHead', newHead)
    await this.state.storage.delete('lastBlockHash')

    // Notify sync worker of reorg
    await notifySyncReorg(this.env.SYNC_WORKER_URL, newHead)

    console.log(`Reorg handled: rolled back to ${newHead}, epoch ${reorgEpoch}`)
  }
}

/** Worker entry point */
export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)

    // Route to BlockFeedDO
    if (url.pathname.startsWith('/feed/')) {
      const id = env.BLOCK_FEED.idFromName('base-8453')
      const stub = env.BLOCK_FEED.get(id)
      // Preserve query string when routing to DO
      const doPath = url.pathname.replace('/feed', '') + url.search
      const doUrl = new URL(doPath, url.origin)
      return stub.fetch(new Request(doUrl, request))
    }

    // Health check
    if (url.pathname === '/health') {
      return Response.json({ status: 'ok', service: 'worker-block' })
    }

    return new Response('worker-block', { status: 200 })
  },
}
