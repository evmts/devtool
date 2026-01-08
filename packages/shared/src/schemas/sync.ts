/**
 * Sync types for long-poll block stream and invalidation journal.
 * Based on ARCHITECTURE.md section 4.
 */

import type { Address, BlockNumber, Hash, Timestamp } from './common.js'

/**
 * Summary of a block for sync responses.
 * Lightweight - no full tx data.
 */
export type BlockSummary = {
  readonly number: BlockNumber
  readonly hash: Hash
  readonly parentHash: Hash
  readonly timestamp: Timestamp
  readonly txCount: number
  readonly gasUsed: bigint
  readonly gasLimit: bigint
}

/**
 * Write set for coarse invalidation.
 * Contains addresses that had state changes in a block.
 */
export type WriteSet = {
  readonly block: BlockNumber
  readonly addresses: readonly Address[]
}

/**
 * Response from GET /sync/blocks?cursor=<blockNumber>
 *
 * Behaviors:
 * - cursor < processedHead: returns blocks [cursor+1..processedHead]
 * - cursor >= processedHead: long-polls until new block or timeout
 * - cursor too old: returns reset=true, client must clear caches
 */
export type SyncResponse = {
  /** Latest processed block number */
  readonly head: BlockNumber
  /** Client must drop local state and refetch */
  readonly reset?: boolean
  /** Consecutive blocks after cursor (if any) */
  readonly blocks?: readonly BlockSummary[]
  /** Invalidations keyed by block */
  readonly writes?: readonly WriteSet[]
}

/**
 * Sync cursor state stored client-side.
 */
export type SyncCursor = {
  /** Last block number seen */
  readonly lastBlockSeen: BlockNumber
  /** Per-address last write block (for cache epochs) */
  readonly epochs: Record<Address, BlockNumber>
}

/**
 * Sync request parameters.
 */
export type SyncRequest = {
  readonly cursor: BlockNumber
}
