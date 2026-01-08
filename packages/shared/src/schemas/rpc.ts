/**
 * JSON-RPC request/response types for /rpc/:chainId gateway.
 * Based on ARCHITECTURE.md section 6.
 */

import type { ChainId, Hex } from './common.js'

/**
 * JSON-RPC 2.0 request.
 */
export type JsonRpcRequest<TParams = unknown> = {
  readonly jsonrpc: '2.0'
  readonly id: string | number | null
  readonly method: string
  readonly params?: TParams
}

/**
 * JSON-RPC 2.0 success response.
 */
export type JsonRpcSuccessResponse<TResult = unknown> = {
  readonly jsonrpc: '2.0'
  readonly id: string | number | null
  readonly result: TResult
}

/**
 * JSON-RPC 2.0 error object.
 */
export type JsonRpcError = {
  readonly code: number
  readonly message: string
  readonly data?: unknown
}

/**
 * JSON-RPC 2.0 error response.
 */
export type JsonRpcErrorResponse = {
  readonly jsonrpc: '2.0'
  readonly id: string | number | null
  readonly error: JsonRpcError
}

/**
 * JSON-RPC 2.0 response (success or error).
 */
export type JsonRpcResponse<TResult = unknown> =
  | JsonRpcSuccessResponse<TResult>
  | JsonRpcErrorResponse

/**
 * Batch JSON-RPC request.
 */
export type JsonRpcBatchRequest = readonly JsonRpcRequest[]

/**
 * Batch JSON-RPC response.
 */
export type JsonRpcBatchResponse = readonly JsonRpcResponse[]

/**
 * Standard JSON-RPC error codes.
 */
export const JSON_RPC_ERROR_CODES = {
  PARSE_ERROR: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  INTERNAL_ERROR: -32603,
  // Server errors
  SERVER_ERROR: -32000,
  // Custom gateway errors
  UNAUTHORIZED: -32001,
  RATE_LIMITED: -32002,
  METHOD_NOT_ALLOWED: -32003,
} as const

/**
 * MVP allowlist methods for RPC gateway.
 * Based on ARCHITECTURE.md section 6.
 */
export const RPC_ALLOWLIST = [
  'eth_getStorageAt',
  'eth_getCode',
  'eth_getBalance',
  'eth_getTransactionCount',
  'eth_getTransactionByHash',
  'eth_getTransactionReceipt',
  'eth_blockNumber',
  'eth_getBlockByNumber',
  'eth_getBlockByHash',
  'eth_call',
  'eth_estimateGas',
  'eth_chainId',
] as const

export type AllowedRpcMethod = (typeof RPC_ALLOWLIST)[number]

/**
 * Denied methods (security: never proxy these).
 */
export const RPC_DENYLIST = [
  'eth_sendRawTransaction',
  'eth_sendTransaction',
  'eth_sign',
  'personal_sign',
  'eth_signTypedData',
  'eth_signTypedData_v4',
  'eth_accounts',
  'eth_requestAccounts',
  'wallet_',
] as const

/**
 * RPC gateway request with auth token.
 */
export type GatewayRequest = {
  readonly chainId: ChainId
  readonly request: JsonRpcRequest
  /** Epoch header for cache key */
  readonly epoch?: number
  /** Auth token */
  readonly token?: string
}

/**
 * RPC gateway response with metadata.
 */
export type GatewayResponse<TResult = unknown> = {
  readonly response: JsonRpcResponse<TResult>
  /** Latest processed block */
  readonly processedHead?: number
  /** Cache status */
  readonly cacheStatus?: 'HIT' | 'MISS' | 'BYPASS'
}

/**
 * Common RPC method params/results.
 */

export type EthGetStorageAtParams = [address: Hex, slot: Hex, block: Hex | 'latest']
export type EthGetStorageAtResult = Hex

export type EthGetCodeParams = [address: Hex, block: Hex | 'latest']
export type EthGetCodeResult = Hex

export type EthGetBalanceParams = [address: Hex, block: Hex | 'latest']
export type EthGetBalanceResult = Hex

export type EthGetTransactionCountParams = [address: Hex, block: Hex | 'latest']
export type EthGetTransactionCountResult = Hex

export type EthBlockNumberParams = []
export type EthBlockNumberResult = Hex

export type EthCallParams = [
  tx: {
    readonly from?: Hex
    readonly to?: Hex
    readonly gas?: Hex
    readonly gasPrice?: Hex
    readonly value?: Hex
    readonly data?: Hex
  },
  block: Hex | 'latest',
]
export type EthCallResult = Hex

/**
 * Transaction object from eth_getTransactionByHash.
 */
export type RpcTransaction = {
  readonly hash: Hex
  readonly nonce: Hex
  readonly blockHash: Hex | null
  readonly blockNumber: Hex | null
  readonly transactionIndex: Hex | null
  readonly from: Hex
  readonly to: Hex | null
  readonly value: Hex
  readonly gasPrice?: Hex
  readonly maxFeePerGas?: Hex
  readonly maxPriorityFeePerGas?: Hex
  readonly gas: Hex
  readonly input: Hex
  readonly v: Hex
  readonly r: Hex
  readonly s: Hex
  readonly type?: Hex
  readonly chainId?: Hex
  readonly accessList?: readonly { address: Hex; storageKeys: readonly Hex[] }[]
}

/**
 * Transaction receipt from eth_getTransactionReceipt.
 */
export type RpcTransactionReceipt = {
  readonly transactionHash: Hex
  readonly transactionIndex: Hex
  readonly blockHash: Hex
  readonly blockNumber: Hex
  readonly from: Hex
  readonly to: Hex | null
  readonly cumulativeGasUsed: Hex
  readonly effectiveGasPrice: Hex
  readonly gasUsed: Hex
  readonly contractAddress: Hex | null
  readonly logs: readonly RpcLog[]
  readonly logsBloom: Hex
  readonly status: Hex
  readonly type?: Hex
}

/**
 * Log from transaction receipt.
 */
export type RpcLog = {
  readonly address: Hex
  readonly topics: readonly Hex[]
  readonly data: Hex
  readonly blockNumber: Hex
  readonly transactionHash: Hex
  readonly transactionIndex: Hex
  readonly blockHash: Hex
  readonly logIndex: Hex
  readonly removed: boolean
}

/**
 * Block object from eth_getBlockByNumber.
 */
export type RpcBlock = {
  readonly number: Hex
  readonly hash: Hex
  readonly parentHash: Hex
  readonly nonce: Hex
  readonly sha3Uncles: Hex
  readonly logsBloom: Hex
  readonly transactionsRoot: Hex
  readonly stateRoot: Hex
  readonly receiptsRoot: Hex
  readonly miner: Hex
  readonly difficulty: Hex
  readonly totalDifficulty: Hex
  readonly extraData: Hex
  readonly size: Hex
  readonly gasLimit: Hex
  readonly gasUsed: Hex
  readonly timestamp: Hex
  readonly transactions: readonly (Hex | RpcTransaction)[]
  readonly uncles: readonly Hex[]
  readonly baseFeePerGas?: Hex
}

/**
 * Type guard for JSON-RPC error response.
 */
export const isJsonRpcError = (
  response: JsonRpcResponse
): response is JsonRpcErrorResponse => 'error' in response

/**
 * Type guard for JSON-RPC success response.
 */
export const isJsonRpcSuccess = <T>(
  response: JsonRpcResponse<T>
): response is JsonRpcSuccessResponse<T> => 'result' in response
