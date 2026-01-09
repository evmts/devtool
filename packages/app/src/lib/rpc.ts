import type {
	JsonRpcRequest,
	JsonRpcResponse,
	RpcBlock,
	RpcTransaction,
	RpcTransactionReceipt,
} from '@devtool/shared';
import { isJsonRpcError } from '@devtool/shared';
import { getValidToken } from './auth';

const BASE_CHAIN_ID = 8453;

async function rpcRequest<T>(method: string, params: unknown[] = []): Promise<T> {
	const body: JsonRpcRequest = {
		jsonrpc: '2.0',
		id: Date.now(),
		method,
		params,
	};

	const token = await getValidToken();
	const headers: Record<string, string> = { 'Content-Type': 'application/json' };
	if (token) {
		headers['Authorization'] = `Bearer ${token}`;
	}

	const res = await fetch(`/rpc/${BASE_CHAIN_ID}`, {
		method: 'POST',
		headers,
		body: JSON.stringify(body),
	});

	if (!res.ok) {
		throw new Error(`RPC request failed: ${res.status}`);
	}

	const payload = (await res.json()) as JsonRpcResponse<T>;
	if (isJsonRpcError(payload)) {
		throw new Error(payload.error?.message || 'RPC error');
	}

	return payload.result as T;
}

export async function getTransactionByHash(hash: string): Promise<RpcTransaction | null> {
	return rpcRequest<RpcTransaction | null>('eth_getTransactionByHash', [hash]);
}

export async function getTransactionReceipt(hash: string): Promise<RpcTransactionReceipt | null> {
	return rpcRequest<RpcTransactionReceipt | null>('eth_getTransactionReceipt', [hash]);
}

export async function getBlockByNumber(
	blockNumber: string,
	includeTransactions = false
): Promise<RpcBlock | null> {
	return rpcRequest<RpcBlock | null>('eth_getBlockByNumber', [blockNumber, includeTransactions]);
}

export async function getBlockNumber(): Promise<number> {
	const hex = await rpcRequest<string>('eth_blockNumber', []);
	return Number.parseInt(hex, 16);
}

export async function getBalance(address: string, blockTag = 'latest'): Promise<bigint> {
	const hex = await rpcRequest<string>('eth_getBalance', [address, blockTag]);
	return BigInt(hex);
}

export async function getTransactionCount(address: string, blockTag = 'latest'): Promise<bigint> {
	const hex = await rpcRequest<string>('eth_getTransactionCount', [address, blockTag]);
	return BigInt(hex);
}

export async function getBytecode(address: string): Promise<string> {
	return rpcRequest<string>('eth_getCode', [address, 'latest']);
}
