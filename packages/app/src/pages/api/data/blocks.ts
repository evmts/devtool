import type { APIContext } from 'astro';

/** Default RPC URL for Base mainnet */
const DEFAULT_RPC_URL = 'https://mainnet.base.org';

/** Number of blocks per page */
const PAGE_SIZE = 10;

/** RPC block response */
interface RpcBlock {
	number: string;
	hash: string;
	parentHash: string;
	timestamp: string;
	gasUsed: string;
	gasLimit: string;
	baseFeePerGas?: string;
	transactions: unknown[];
	miner: string;
}

/** Wire format for API response */
interface BlockWire {
	num: number;
	hash: string;
	timestamp: number;
	gas_used: string;
	gas_limit: string;
	base_fee_per_gas: string | null;
	tx_count: number;
	parent_hash: string;
	miner: string;
}

/** Get RPC URL from environment */
function getRpcUrl(locals: APIContext['locals']): string {
	const runtime = (locals as { runtime?: { env?: Record<string, string> } }).runtime;
	return runtime?.env?.JSON_RPC_URL || import.meta.env.JSON_RPC_URL || DEFAULT_RPC_URL;
}

/** Fetch latest block number */
async function fetchBlockNumber(rpcUrl: string): Promise<number | null> {
	try {
		const res = await fetch(rpcUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				jsonrpc: '2.0',
				id: 1,
				method: 'eth_blockNumber',
				params: [],
			}),
		});
		if (!res.ok) return null;
		const data = (await res.json()) as { result?: string };
		if (!data.result) return null;
		return Number.parseInt(data.result, 16);
	} catch {
		return null;
	}
}

/** Fetch single block by number */
async function fetchBlock(rpcUrl: string, blockNum: number): Promise<RpcBlock | null> {
	try {
		const res = await fetch(rpcUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				jsonrpc: '2.0',
				id: 1,
				method: 'eth_getBlockByNumber',
				params: [`0x${blockNum.toString(16)}`, false],
			}),
		});
		if (!res.ok) return null;
		const data = (await res.json()) as { result?: RpcBlock };
		return data.result || null;
	} catch {
		return null;
	}
}

/** Convert RPC block to wire format */
function toWireFormat(block: RpcBlock): BlockWire {
	return {
		num: Number.parseInt(block.number, 16),
		hash: block.hash,
		timestamp: Number.parseInt(block.timestamp, 16),
		gas_used: BigInt(block.gasUsed).toString(),
		gas_limit: BigInt(block.gasLimit).toString(),
		base_fee_per_gas: block.baseFeePerGas ? BigInt(block.baseFeePerGas).toString() : null,
		tx_count: block.transactions.length,
		parent_hash: block.parentHash,
		miner: block.miner,
	};
}

/** Fetch multiple blocks in parallel */
async function fetchBlocks(
	rpcUrl: string,
	startBlock: number,
	count: number,
	direction: 'next' | 'prev'
): Promise<BlockWire[]> {
	const blocks: BlockWire[] = [];
	const promises: Promise<RpcBlock | null>[] = [];

	for (let i = 0; i < count; i++) {
		const blockNum = direction === 'prev' ? startBlock + i : startBlock - i;
		if (blockNum < 0) break;
		promises.push(fetchBlock(rpcUrl, blockNum));
	}

	const results = await Promise.all(promises);
	for (const result of results) {
		if (result) {
			blocks.push(toWireFormat(result));
		}
	}

	return blocks;
}

export async function GET(context: APIContext) {
	const search = new URL(context.request.url).searchParams;
	const cursor = search.get('cursor') || undefined;
	const direction = search.get('direction') || undefined;

	// Validate direction
	if (direction && direction !== 'next' && direction !== 'prev') {
		return new Response(JSON.stringify({ error: 'Invalid direction' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	const rpcUrl = getRpcUrl(context.locals);

	// Get latest block number if no cursor
	let startBlock: number;
	let latestBlock: number | null = null;

	if (cursor) {
		const parsed = Number.parseInt(cursor, 10);
		if (Number.isNaN(parsed) || parsed < 0) {
			return new Response(JSON.stringify({ error: 'Invalid cursor' }), {
				status: 400,
				headers: { 'Content-Type': 'application/json' },
			});
		}
		startBlock = parsed;
	} else {
		latestBlock = await fetchBlockNumber(rpcUrl);
		if (latestBlock === null) {
			return new Response(JSON.stringify({ error: 'Failed to fetch latest block' }), {
				status: 502,
				headers: { 'Content-Type': 'application/json' },
			});
		}
		startBlock = latestBlock;
	}

	// Fetch blocks
	// When no cursor, always fetch from latest going backward (direction 'next')
	// direction=prev only makes sense with a cursor (to page toward newer blocks)
	const dir = cursor && direction === 'prev' ? 'prev' : 'next';
	const blocks = await fetchBlocks(rpcUrl, startBlock, PAGE_SIZE, dir);

	if (blocks.length === 0) {
		return new Response(JSON.stringify({ error: 'No blocks found' }), {
			status: 404,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	// Calculate pagination cursors
	const firstNum = blocks[0]?.num ?? startBlock;
	const lastNum = blocks[blocks.length - 1]?.num ?? startBlock;

	// Get latest block if we don't have it yet (for determining if more newer blocks exist)
	if (latestBlock === null) {
		latestBlock = await fetchBlockNumber(rpcUrl);
	}

	let next = '';
	let prev = '';

	if (cursor && direction === 'prev') {
		// Paging to newer blocks (only valid with cursor)
		next = firstNum > 0 ? String(firstNum - 1) : '';
		prev = latestBlock !== null && lastNum < latestBlock ? String(lastNum + 1) : '';
	} else {
		// Default: paging to older blocks (initial load or direction=next)
		next = lastNum > 0 ? String(lastNum - 1) : '';
		prev = cursor && latestBlock !== null && firstNum < latestBlock ? String(firstNum + 1) : '';
	}

	return new Response(JSON.stringify({ blocks, next, prev }), {
		headers: {
			'Content-Type': 'application/json',
			'Cache-Control': 'public, max-age=2',
		},
	});
}
