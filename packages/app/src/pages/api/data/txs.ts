import type { JsonRpcRequest, JsonRpcResponse, RpcBlock, RpcTransaction } from '@devtool/shared';
import type { APIContext } from 'astro';

type RpcBlockWithTxs = Omit<RpcBlock, 'transactions'> & {
	transactions: RpcTransaction[];
};

async function rpcCall<T>(rpcUrl: string, method: string, params: unknown[]): Promise<T | null> {
	const rpcRequest: JsonRpcRequest = {
		jsonrpc: '2.0',
		id: Date.now(),
		method,
		params,
	};

	const res = await fetch(rpcUrl, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(rpcRequest),
	});

	if (!res.ok) return null;

	const rpcResponse = (await res.json()) as JsonRpcResponse<T>;
	if ('error' in rpcResponse) return null;

	return rpcResponse.result;
}

function transformTx(tx: RpcTransaction, blockNum: number) {
	return {
		hash: tx.hash,
		block_num: blockNum,
		tx_idx: tx.transactionIndex ? Number.parseInt(tx.transactionIndex, 16) : 0,
		from: tx.from,
		to: tx.to,
		value: BigInt(tx.value).toString(),
		gas: BigInt(tx.gas).toString(),
		gas_price: tx.gasPrice ? BigInt(tx.gasPrice).toString() : null,
		max_fee_per_gas: tx.maxFeePerGas ? BigInt(tx.maxFeePerGas).toString() : null,
		max_priority_fee_per_gas: tx.maxPriorityFeePerGas
			? BigInt(tx.maxPriorityFeePerGas).toString()
			: null,
		input: tx.input,
		nonce: Number.parseInt(tx.nonce, 16),
		type: tx.type ? Number.parseInt(tx.type, 16) : 0,
	};
}

export async function GET(context: APIContext) {
	const search = new URL(context.request.url).searchParams;

	const limitParam = search.get('limit');
	const blockParam = search.get('block');

	// Validate and clamp limit
	const parsedLimit = limitParam ? Number.parseInt(limitParam, 10) : 10;
	if (Number.isNaN(parsedLimit) || parsedLimit < 1) {
		return new Response(JSON.stringify({ error: 'Invalid limit parameter' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}
	const limit = Math.min(parsedLimit, 100); // Cap at 100

	// Validate block if provided
	let parsedBlock: number | undefined;
	if (blockParam) {
		parsedBlock = Number.parseInt(blockParam, 10);
		if (Number.isNaN(parsedBlock) || parsedBlock < 0) {
			return new Response(JSON.stringify({ error: 'Invalid block parameter' }), {
				status: 400,
				headers: { 'Content-Type': 'application/json' },
			});
		}
	}

	// Get JSON_RPC_URL from env
	const runtime = context.locals.runtime as { env?: { JSON_RPC_URL?: string } } | undefined;
	const rpcUrl = runtime?.env?.JSON_RPC_URL || import.meta.env.JSON_RPC_URL;

	if (!rpcUrl) {
		return new Response(JSON.stringify({ error: 'RPC URL not configured' }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	try {
		const txs: ReturnType<typeof transformTx>[] = [];
		let currentBlock: number;

		// If specific block requested, use that; otherwise get latest
		if (parsedBlock !== undefined) {
			currentBlock = parsedBlock;
		} else {
			// Get latest block number
			const latestBlockHex = await rpcCall<string>(rpcUrl, 'eth_blockNumber', []);
			if (!latestBlockHex) {
				return new Response(JSON.stringify({ error: 'Failed to get latest block' }), {
					status: 502,
					headers: { 'Content-Type': 'application/json' },
				});
			}
			currentBlock = Number.parseInt(latestBlockHex, 16);
		}

		// Fetch transactions from blocks until we have enough
		// If a specific block is requested, only fetch from that block
		const maxBlocksToCheck = parsedBlock !== undefined ? 1 : 10; // Limit iterations
		let blocksChecked = 0;

		while (txs.length < limit && currentBlock >= 0 && blocksChecked < maxBlocksToCheck) {
			const blockHex = `0x${currentBlock.toString(16)}`;
			const block = await rpcCall<RpcBlockWithTxs>(rpcUrl, 'eth_getBlockByNumber', [
				blockHex,
				true,
			]);

			// For specific block request, fail if block not found
			if (parsedBlock !== undefined && !block) {
				return new Response(JSON.stringify({ error: 'Block not found' }), {
					status: 404,
					headers: { 'Content-Type': 'application/json' },
				});
			}

			if (block && Array.isArray(block.transactions)) {
				const blockNum = Number.parseInt(block.number, 16);
				for (let i = 0; i < block.transactions.length && txs.length < limit; i++) {
					const tx = block.transactions[i];
					if (typeof tx === 'object' && tx !== null) {
						txs.push(transformTx(tx, blockNum));
					}
				}
			}

			currentBlock--;
			blocksChecked++;
		}

		return new Response(JSON.stringify(txs), {
			headers: {
				'Content-Type': 'application/json',
				'Cache-Control': 'public, max-age=2',
			},
		});
	} catch (err) {
		console.error('Failed to fetch transactions:', err);
		return new Response(JSON.stringify({ error: 'Failed to fetch transactions' }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		});
	}
}
