import type {
	Address,
	Hash,
	Hex,
	JsonRpcRequest,
	JsonRpcResponse,
	RpcBlock,
	RpcLog,
} from '@devtool/shared';
import type { APIContext } from 'astro';
import { decodeAbiParameters, parseAbiParameters } from 'viem';

const ENTRYPOINTS = [
	'0x5ff137d4b0fdcd49dca30c7cf57e578a026d2789',
	'0x0000000071727de22e5e9d8baf0edac6f37da032',
];

const USER_OP_EVENT_TOPIC = '0x49628fd1471006c1482da88028e9ce4dbb080b815c9b0344d39e5a8e6ec1419f';

const FALLBACK_BLOCK_RANGE = 100_000;
const MAX_LIMIT = 100;

function getRpcUrl(locals: APIContext['locals']): string | undefined {
	const runtime = locals.runtime as { env?: { JSON_RPC_URL?: string } } | undefined;
	return runtime?.env?.JSON_RPC_URL || import.meta.env.JSON_RPC_URL;
}

async function rpcCall<T>(rpcUrl: string, method: string, params: unknown[]): Promise<T> {
	const payload: JsonRpcRequest = {
		jsonrpc: '2.0',
		id: Date.now(),
		method,
		params,
	};

	const res = await fetch(rpcUrl, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(payload),
	});

	if (!res.ok) {
		throw new Error(`RPC request failed: ${res.status}`);
	}

	const response = (await res.json()) as JsonRpcResponse<T>;
	if ('error' in response) {
		throw new Error(response.error?.message || 'RPC error');
	}

	return response.result as T;
}

function parseAddressTopic(topic: string): Address {
	return `0x${topic.slice(-40)}`.toLowerCase() as Address;
}

function isZeroTopic(topic: string): boolean {
	return /^0x0{64}$/.test(topic);
}

function padTopicAddress(address: Address): string {
	return `0x${address.toLowerCase().slice(2).padStart(64, '0')}`;
}

async function fetchLogsWithFallback(
	rpcUrl: string,
	filter: Record<string, unknown>
): Promise<RpcLog[]> {
	try {
		return await rpcCall<RpcLog[]>(rpcUrl, 'eth_getLogs', [
			{ ...filter, fromBlock: '0x0', toBlock: 'latest' },
		]);
	} catch {
		const latestHex = await rpcCall<string>(rpcUrl, 'eth_blockNumber', []);
		const latest = Number.parseInt(latestHex, 16);
		const fromBlock = Math.max(0, latest - FALLBACK_BLOCK_RANGE);
		return rpcCall<RpcLog[]>(rpcUrl, 'eth_getLogs', [
			{
				...filter,
				fromBlock: `0x${fromBlock.toString(16)}`,
				toBlock: latestHex,
			},
		]);
	}
}

async function getBlockTimestamp(
	rpcUrl: string,
	blockNumberHex: Hex,
	cache: Map<string, number>
): Promise<number | null> {
	const cached = cache.get(blockNumberHex);
	if (cached !== undefined) return cached;
	const block = await rpcCall<RpcBlock | null>(rpcUrl, 'eth_getBlockByNumber', [
		blockNumberHex,
		false,
	]);
	if (!block) return null;
	const timestamp = Number.parseInt(block.timestamp, 16);
	cache.set(blockNumberHex, timestamp);
	return timestamp;
}

export async function GET(context: APIContext) {
	const search = new URL(context.request.url).searchParams;
	const sender = search.get('sender');
	const limitParam = search.get('limit');

	if (!sender || !/^0x[a-fA-F0-9]{40}$/.test(sender)) {
		return new Response(JSON.stringify({ error: 'Invalid sender address' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	const parsedLimit = limitParam ? Number.parseInt(limitParam, 10) : 20;
	if (Number.isNaN(parsedLimit) || parsedLimit < 1) {
		return new Response(JSON.stringify({ error: 'Invalid limit' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	const limit = Math.min(parsedLimit, MAX_LIMIT);
	const rpcUrl = getRpcUrl(context.locals);

	if (!rpcUrl) {
		return new Response(JSON.stringify({ error: 'RPC URL not configured' }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	try {
		const logs = await fetchLogsWithFallback(rpcUrl, {
			address: ENTRYPOINTS,
			topics: [USER_OP_EVENT_TOPIC, null, padTopicAddress(sender as Address)],
		});

		const blockCache = new Map<string, number>();
		const results = [];

		const selectedLogs = logs.slice(-limit).reverse();
		for (const log of selectedLogs) {
			const paymasterTopic = log.topics[3] ?? '';
			const paymaster =
				!paymasterTopic || isZeroTopic(paymasterTopic)
					? undefined
					: parseAddressTopic(paymasterTopic);

			const [nonce, success, actualGasCost, actualGasUsed] = decodeAbiParameters(
				parseAbiParameters('uint256,bool,uint256,uint256'),
				log.data as `0x${string}`
			);

			const blockNumber = Number.parseInt(log.blockNumber, 16);
			const timestamp = await getBlockTimestamp(rpcUrl, log.blockNumber as Hex, blockCache);

			results.push({
				hash: log.topics[1].toLowerCase() as Hash,
				status: success ? 'included' : 'failed',
				sender: parseAddressTopic(log.topics[2] ?? ''),
				nonce: nonce.toString(),
				entryPoint: log.address.toLowerCase() as Address,
				bundlerTxHash: log.transactionHash.toLowerCase() as Hash,
				blockNumber: blockNumber.toString(),
				timestamp: timestamp ?? undefined,
				executionGasUsed: actualGasUsed.toString(),
				actualGasCost: actualGasCost.toString(),
				success,
				paymaster,
			});
		}

		return new Response(JSON.stringify(results), {
			headers: {
				'Content-Type': 'application/json',
				'Cache-Control': 'public, max-age=30',
			},
		});
	} catch (err) {
		console.error('Failed to fetch UserOperations:', err);
		return new Response(JSON.stringify({ error: 'Failed to fetch UserOperations' }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		});
	}
}
