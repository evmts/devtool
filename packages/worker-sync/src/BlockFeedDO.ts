/**
 * BlockFeedDO - Durable Object for block sync.
 * Manages processedHead, journal, and long-poll coordination.
 *
 * One instance per chain (keyed by chainId, e.g. "8453" for Base).
 */

import type { BlockSummaryWire, Hex, SyncResponseWire, WriteSetWire } from '@devtool/shared';
import { JOURNAL_RETENTION, Journal } from './journal.js';
import { LONG_POLL_TIMEOUT_MS, LongPollManager } from './long-poll.js';

/** DO storage keys */
const KEY_PROCESSED_HEAD = 'processedHead';
const KEY_REORG_EPOCH = 'reorgEpoch';

/** Block summary storage prefix */
const BLOCK_PREFIX = 'block:';

/** State managed by the DO */
export interface BlockFeedState {
	processedHead: number;
	reorgEpoch: number;
}

/**
 * BlockFeedDO manages sync state for a single chain.
 */
export class BlockFeedDO implements DurableObject {
	private state: DurableObjectState;
	private journal: Journal;
	private longPoll: LongPollManager;

	// Cached state (loaded on first request)
	private processedHead: number | null = null;
	private reorgEpoch: number | null = null;

	constructor(state: DurableObjectState, _env: unknown) {
		this.state = state;
		this.journal = new Journal(state.storage);
		this.longPoll = new LongPollManager();
	}

	/** Load state from storage (lazy), returns { head, epoch } */
	private async loadState(): Promise<{ head: number; epoch: number }> {
		if (this.processedHead !== null && this.reorgEpoch !== null) {
			return { head: this.processedHead, epoch: this.reorgEpoch };
		}

		const [head, epoch] = await Promise.all([
			this.state.storage.get<number>(KEY_PROCESSED_HEAD),
			this.state.storage.get<number>(KEY_REORG_EPOCH),
		]);

		this.processedHead = head ?? 0;
		this.reorgEpoch = epoch ?? 0;
		return { head: this.processedHead, epoch: this.reorgEpoch };
	}

	/** Get current head (loads state if needed) */
	async getHead(): Promise<number> {
		const { head } = await this.loadState();
		return head;
	}

	/**
	 * Handle sync request: GET /sync/blocks?cursor=<n>&epoch=<n>
	 *
	 * Returns SyncResponseWire:
	 * - cursor < head: return blocks [cursor+1..head] immediately
	 * - cursor >= head: long-poll until new block or timeout
	 * - cursor too old: return reset=true
	 * - reorg detected (epoch mismatch): return reset=true
	 */
	async handleSync(cursor: number, clientEpoch?: number): Promise<SyncResponseWire> {
		const { head, epoch } = await this.loadState();

		// Reorg detected: client has stale epoch
		if (clientEpoch !== undefined && clientEpoch !== epoch) {
			return {
				head,
				reset: true,
			};
		}

		// Cursor too old (beyond journal retention)
		if (cursor < head && !this.journal.isWithinRetention(cursor, head)) {
			return {
				head,
				reset: true,
			};
		}

		// Cursor behind head: return available blocks
		if (cursor < head) {
			return this.buildResponse(cursor + 1, head);
		}

		// Cursor at head: long-poll
		const epochBeforeWait = epoch;
		const notified = await this.longPoll.wait(LONG_POLL_TIMEOUT_MS);

		// Reload state after wait (may have changed)
		this.processedHead = null; // Force reload
		this.reorgEpoch = null;
		const { head: newHead, epoch: newEpoch } = await this.loadState();

		// Check for reorg during wait
		if (newEpoch !== epochBeforeWait) {
			return {
				head: newHead,
				reset: true,
			};
		}

		if (newHead > cursor) {
			return this.buildResponse(cursor + 1, newHead);
		}

		// Timeout or no new blocks
		return { head: newHead };
	}

	/**
	 * Build response with blocks and write-sets for range [start, end]
	 */
	private async buildResponse(start: number, end: number): Promise<SyncResponseWire> {
		const [blocks, writes] = await Promise.all([
			this.getBlockSummaries(start, end),
			this.journal.getRange(start, end),
		]);

		return {
			head: end,
			blocks: blocks.length > 0 ? blocks : undefined,
			writes: writes.length > 0 ? writes : undefined,
		};
	}

	/** Get block summaries for range [start, end] */
	private async getBlockSummaries(start: number, end: number): Promise<BlockSummaryWire[]> {
		if (start > end) return [];

		const keys: string[] = [];
		for (let b = start; b <= end; b++) {
			keys.push(`${BLOCK_PREFIX}${b}`);
		}

		const entries = await this.state.storage.get<BlockSummaryWire>(keys);
		const result: BlockSummaryWire[] = [];

		for (let b = start; b <= end; b++) {
			const block = entries.get(`${BLOCK_PREFIX}${b}`);
			if (block) result.push(block);
		}

		return result;
	}

	/**
	 * Called by block processor to record new block.
	 * Stores block summary and write-set, updates head, notifies waiters.
	 */
	async recordBlock(block: BlockSummaryWire, addresses: readonly string[]): Promise<void> {
		const { head } = await this.loadState();

		// Verify block is sequential
		if (block.number !== head + 1) {
			throw new Error(`Out of order block: expected ${head + 1}, got ${block.number}`);
		}

		// Store block and write-set
		await this.state.storage.put(`${BLOCK_PREFIX}${block.number}`, block);
		await this.journal.put(block.number, addresses);

		// Update head
		this.processedHead = block.number;
		await this.state.storage.put(KEY_PROCESSED_HEAD, this.processedHead);

		// Truncate old journal entries
		await this.journal.truncate(this.processedHead);

		// Clean up old block summaries (keep same window as journal)
		await this.cleanupOldBlocks(this.processedHead);

		// Notify all waiting long-poll requests
		this.longPoll.notifyAll();
	}

	/** Clean up block summaries older than retention window (O(1) per block) */
	private async cleanupOldBlocks(head: number): Promise<void> {
		const oldest = this.journal.oldestRetainedBlock(head);
		if (oldest <= 0) return;

		// Delete by computed key (one block per call, the one that just fell out of window)
		const toDelete = `${BLOCK_PREFIX}${oldest - 1}`;
		await this.state.storage.delete(toDelete);
	}

	/**
	 * Handle reorg by resetting state.
	 * Called when block processor detects parent hash mismatch.
	 */
	async handleReorg(newHead: number): Promise<void> {
		await this.loadState();

		// Increment reorg epoch
		this.reorgEpoch = (this.reorgEpoch ?? 0) + 1;
		await this.state.storage.put(KEY_REORG_EPOCH, this.reorgEpoch);

		// Clear all blocks and journal entries
		const allBlocks = await this.state.storage.list({ prefix: BLOCK_PREFIX });
		const allJournal = await this.state.storage.list({ prefix: 'journal:' });

		const toDelete = [...allBlocks.keys(), ...allJournal.keys()];
		if (toDelete.length > 0) {
			await this.state.storage.delete(toDelete);
		}

		// Reset head to new position
		this.processedHead = newHead;
		await this.state.storage.put(KEY_PROCESSED_HEAD, this.processedHead);

		// Notify waiters so they refetch
		this.longPoll.notifyAll();
	}

	/**
	 * HTTP request handler for the DO.
	 */
	async fetch(request: Request): Promise<Response> {
		const url = new URL(request.url);

		// GET /sync/blocks?cursor=<n>&epoch=<n>
		if (url.pathname === '/sync/blocks' && request.method === 'GET') {
			const cursorParam = url.searchParams.get('cursor');
			const epochParam = url.searchParams.get('epoch');
			const cursor = cursorParam ? Number.parseInt(cursorParam, 10) : 0;
			const clientEpoch = epochParam ? Number.parseInt(epochParam, 10) : undefined;

			if (Number.isNaN(cursor) || cursor < 0) {
				return new Response(JSON.stringify({ error: 'invalid cursor' }), {
					status: 400,
					headers: { 'Content-Type': 'application/json' },
				});
			}

			const response = await this.handleSync(cursor, clientEpoch);
			await this.loadState();
			return new Response(JSON.stringify(response), {
				headers: {
					'Content-Type': 'application/json',
					'X-Processed-Head': String(response.head),
					'X-Reorg-Epoch': String(this.reorgEpoch),
				},
			});
		}

		// POST /sync/block - record new block (internal API)
		// TODO: Add auth check - verify request comes from block processor worker
		if (url.pathname === '/sync/block' && request.method === 'POST') {
			const body = (await request.json()) as {
				block: BlockSummaryWire;
				addresses: string[];
			};

			await this.recordBlock(body.block, body.addresses);
			return new Response(JSON.stringify({ ok: true }), {
				headers: { 'Content-Type': 'application/json' },
			});
		}

		// POST /sync/reorg - handle reorg (internal API)
		// TODO: Add auth check - verify request comes from block processor worker
		if (url.pathname === '/sync/reorg' && request.method === 'POST') {
			const body = (await request.json()) as { newHead: number };
			await this.handleReorg(body.newHead);
			return new Response(JSON.stringify({ ok: true }), {
				headers: { 'Content-Type': 'application/json' },
			});
		}

		// GET /sync/status - debug endpoint
		if (url.pathname === '/sync/status' && request.method === 'GET') {
			const { head: statusHead, epoch: statusEpoch } = await this.loadState();
			return new Response(
				JSON.stringify({
					head: statusHead,
					reorgEpoch: statusEpoch,
					waiters: this.longPoll.count,
					oldestRetained: this.journal.oldestRetainedBlock(statusHead),
				}),
				{
					headers: { 'Content-Type': 'application/json' },
				}
			);
		}

		return new Response('Not Found', { status: 404 });
	}
}
