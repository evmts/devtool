import type { JsonRpcRequest, JsonRpcResponse, RpcBlock } from '@devtool/shared';
import type { APIContext } from 'astro';

export async function GET(context: APIContext) {
	const search = new URL(context.request.url).searchParams;

	const numberParam = search.get('number');
	if (!numberParam) {
		return new Response(JSON.stringify({ error: 'Block number required' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	const blockNumber = Number.parseInt(numberParam, 10);
	if (Number.isNaN(blockNumber) || blockNumber < 0) {
		return new Response(JSON.stringify({ error: 'Invalid block number' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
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
		// Convert block number to hex
		const blockHex = `0x${blockNumber.toString(16)}`;

		const rpcRequest: JsonRpcRequest = {
			jsonrpc: '2.0',
			id: 1,
			method: 'eth_getBlockByNumber',
			params: [blockHex, false], // false = don't include full tx objects
		};

		const res = await fetch(rpcUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(rpcRequest),
		});

		if (!res.ok) {
			return new Response(JSON.stringify({ error: 'RPC request failed' }), {
				status: 502,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		const rpcResponse = (await res.json()) as JsonRpcResponse<RpcBlock | null>;

		if ('error' in rpcResponse) {
			return new Response(JSON.stringify({ error: rpcResponse.error?.message || 'RPC error' }), {
				status: 500,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		const block = rpcResponse.result;

		// Block not found
		if (!block) {
			return new Response(JSON.stringify([]), {
				status: 200,
				headers: {
					'Content-Type': 'application/json',
					'Cache-Control': 'public, max-age=5',
				},
			});
		}

		// Transform RPC response to API format
		const responseData = {
			num: Number.parseInt(block.number, 16),
			hash: block.hash,
			timestamp: Number.parseInt(block.timestamp, 16),
			gas_used: BigInt(block.gasUsed).toString(),
			gas_limit: BigInt(block.gasLimit).toString(),
			base_fee_per_gas: block.baseFeePerGas ? BigInt(block.baseFeePerGas).toString() : null,
			tx_count: Array.isArray(block.transactions) ? block.transactions.length : 0,
			parent_hash: block.parentHash,
			miner: block.miner,
		};

		return new Response(JSON.stringify([responseData]), {
			headers: {
				'Content-Type': 'application/json',
				'Cache-Control': 'public, max-age=60',
			},
		});
	} catch (err) {
		console.error('Failed to fetch block:', err);
		return new Response(JSON.stringify({ error: 'Failed to fetch block' }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		});
	}
}
