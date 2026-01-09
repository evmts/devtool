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

async function getBlockTimestamp(rpcUrl: string, blockNumberHex: Hex): Promise<number | null> {
	const block = await rpcCall<RpcBlock | null>(rpcUrl, 'eth_getBlockByNumber', [
		blockNumberHex,
		false,
	]);
	if (!block) return null;
	return Number.parseInt(block.timestamp, 16);
}

export async function GET(context: APIContext) {
	const search = new URL(context.request.url).searchParams;
	const hash = search.get('hash');

	if (!hash || !/^0x[a-fA-F0-9]{64}$/.test(hash)) {
		return new Response(JSON.stringify({ error: 'Invalid UserOperation hash' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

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
			topics: [USER_OP_EVENT_TOPIC, hash],
		});

		if (!logs.length) {
			return new Response(JSON.stringify({ error: 'UserOperation not found' }), {
				status: 404,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		const log = logs[logs.length - 1];
		const sender = parseAddressTopic(log.topics[2] ?? '');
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
		const timestamp = await getBlockTimestamp(rpcUrl, log.blockNumber as Hex);

		const response = {
			hash: hash.toLowerCase() as Hash,
			status: success ? 'included' : 'failed',
			sender,
			nonce: nonce.toString(),
			entryPoint: log.address.toLowerCase() as Address,
			bundlerTxHash: log.transactionHash.toLowerCase() as Hash,
			blockNumber: blockNumber.toString(),
			timestamp: timestamp ?? undefined,
			executionGasUsed: actualGasUsed.toString(),
			actualGasCost: actualGasCost.toString(),
			success,
			paymaster,
		};

		return new Response(JSON.stringify(response), {
			headers: {
				'Content-Type': 'application/json',
				'Cache-Control': 'public, max-age=30',
			},
		});
	} catch (err) {
		console.error('Failed to fetch UserOperation:', err);
		return new Response(JSON.stringify({ error: 'Failed to fetch UserOperation' }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		});
	}
}
