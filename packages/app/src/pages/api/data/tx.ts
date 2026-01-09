import type { JsonRpcRequest, JsonRpcResponse, RpcTransaction } from '@devtool/shared';
import type { APIContext } from 'astro';

export async function GET(context: APIContext) {
	const search = new URL(context.request.url).searchParams;

	const hash = search.get('hash');
	if (!hash) {
		return new Response(JSON.stringify({ error: 'Transaction hash required' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	if (!/^0x[a-fA-F0-9]{64}$/.test(hash)) {
		return new Response(JSON.stringify({ error: 'Invalid transaction hash format' }), {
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
		const rpcRequest: JsonRpcRequest = {
			jsonrpc: '2.0',
			id: 1,
			method: 'eth_getTransactionByHash',
			params: [hash],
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

		const rpcResponse = (await res.json()) as JsonRpcResponse<RpcTransaction | null>;

		if ('error' in rpcResponse) {
			return new Response(JSON.stringify({ error: rpcResponse.error?.message || 'RPC error' }), {
				status: 500,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		const tx = rpcResponse.result;

		// Transaction not found
		if (!tx) {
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
			hash: tx.hash,
			block_num: tx.blockNumber ? Number.parseInt(tx.blockNumber, 16) : null,
			tx_idx: tx.transactionIndex ? Number.parseInt(tx.transactionIndex, 16) : null,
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

		return new Response(JSON.stringify([responseData]), {
			headers: {
				'Content-Type': 'application/json',
				'Cache-Control': 'public, max-age=3600',
			},
		});
	} catch (err) {
		console.error('Failed to fetch transaction:', err);
		return new Response(JSON.stringify({ error: 'Failed to fetch transaction' }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		});
	}
}
