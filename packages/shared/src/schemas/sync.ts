/**
 * Sync types for long-poll block stream and invalidation journal.
 * Based on ARCHITECTURE.md section 4.
 *
 * Note: These are domain types used in the app after parsing.
 * Wire types (JSON-serializable) use string for bigint fields.
 */

import type { Address, BlockNumber, Hash, Hex, Timestamp } from './common.js';

/**
 * Summary of a block for sync responses.
 * Lightweight - no full tx data.
 */
export type BlockSummary = {
	readonly number: BlockNumber;
	readonly hash: Hash;
	readonly parentHash: Hash;
	readonly timestamp: Timestamp;
	readonly txCount: number;
	readonly gasUsed: bigint;
	readonly gasLimit: bigint;
};

/**
 * Wire format for BlockSummary (JSON-serializable).
 * gasUsed/gasLimit are hex strings.
 */
export type BlockSummaryWire = {
	readonly number: number;
	readonly hash: Hex;
	readonly parentHash: Hex;
	readonly timestamp: number;
	readonly txCount: number;
	readonly gasUsed: Hex;
	readonly gasLimit: Hex;
};

/**
 * Write set for coarse invalidation.
 * Contains addresses that had state changes in a block.
 */
export type WriteSet = {
	readonly block: BlockNumber;
	readonly addresses: readonly Address[];
};

/** Wire format for WriteSet */
export type WriteSetWire = {
	readonly block: number;
	readonly addresses: readonly Hex[];
};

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
	readonly head: BlockNumber;
	/** Client must drop local state and refetch */
	readonly reset?: boolean;
	/** Consecutive blocks after cursor (if any) */
	readonly blocks?: readonly BlockSummary[];
	/** Invalidations keyed by block */
	readonly writes?: readonly WriteSet[];
};

/** Wire format for SyncResponse (JSON from server) */
export type SyncResponseWire = {
	readonly head: number;
	readonly reset?: boolean;
	readonly blocks?: readonly BlockSummaryWire[];
	readonly writes?: readonly WriteSetWire[];
};

/**
 * Sync cursor state stored client-side.
 */
export type SyncCursor = {
	/** Last block number seen */
	readonly lastBlockSeen: BlockNumber;
	/** Per-address last write block (for cache epochs) */
	readonly epochs: Record<Address, BlockNumber>;
};

/**
 * Sync request parameters.
 */
export type SyncRequest = {
	readonly cursor: BlockNumber;
};
