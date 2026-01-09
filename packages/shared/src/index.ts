/**
 * @devtool/shared - Canonical schemas for Base explorer + Tevm debugger.
 *
 * All workers and the app import types from this package.
 */

// Common types (Address, Hash, Hex, etc.)
export {
  type Address,
  type Hash,
  type Hex,
  type ChainId,
  type BlockNumber,
  type Timestamp,
  isHex,
  isAddress,
  isHash,
  toAddress,
  toHash,
  toChainId,
  toBlockNumber,
  toTimestamp,
  asChainId,
  asBlockNumber,
  asTimestamp,
  BASE_CHAIN_ID,
  ZERO_ADDRESS,
  ZERO_HASH,
} from './schemas/common.js'

// Sync types (long-poll block stream)
export {
  type BlockSummary,
  type BlockSummaryWire,
  type WriteSet,
  type WriteSetWire,
  type SyncResponse,
  type SyncResponseWire,
  type SyncCursor,
  type SyncRequest,
} from './schemas/sync.js'

// Contract artifact types
export {
  type AbiItemType,
  type AbiStateMutability,
  type AbiParameter,
  type AbiFunctionItem,
  type AbiEventItem,
  type AbiErrorItem,
  type AbiConstructorItem,
  type AbiFallbackItem,
  type AbiReceiveItem,
  type AbiItem,
  type Abi,
  type SolcInput,
  type ContractArtifact,
  type ContractArtifactRequest,
  type ContractInfo,
} from './schemas/contract.js'

// Execution types (Tevm simulation/replay/debug)
export {
  type Opcode,
  type CallType,
  type TraceStep,
  type SourceLocation,
  type CallTrace,
  type DecodedCallData,
  type DecodedValue,
  type EventLog,
  type StorageChange,
  type BalanceChange,
  type NonceChange,
  type CodeChange,
  type StateChanges,
  type ExecutionStatus,
  type ExecutionResult,
  type AccessListEntry,
  type AccessList,
  type SimulationRequest,
  type StateOverrides,
  type AccountOverride,
  type ReplayRequest,
  type TransactionInfo,
} from './schemas/execution.js'

// EIP-4337 UserOperation types
export {
  type UserOpHash,
  type UserOperation,
  type PackedUserOperation,
  type EntryPointVersion,
  ENTRY_POINT_V06,
  ENTRY_POINT_V07,
  type UserOperationEvent,
  type UserOpResult,
  type UserOpWithTrace,
  type UserOpRequest,
  type UserOpListRequest,
  type UserOpSummary,
} from './schemas/userop.js'

// JSON-RPC types
export {
  type JsonRpcRequest,
  type JsonRpcSuccessResponse,
  type JsonRpcError,
  type JsonRpcErrorResponse,
  type JsonRpcResponse,
  type JsonRpcBatchRequest,
  type JsonRpcBatchResponse,
  JSON_RPC_ERROR_CODES,
  RPC_ALLOWLIST,
  type AllowedRpcMethod,
  RPC_DENYLIST,
  type GatewayRequest,
  type GatewayResponse,
  type EthGetStorageAtParams,
  type EthGetStorageAtResult,
  type EthGetCodeParams,
  type EthGetCodeResult,
  type EthGetBalanceParams,
  type EthGetBalanceResult,
  type EthGetTransactionCountParams,
  type EthGetTransactionCountResult,
  type EthBlockNumberParams,
  type EthBlockNumberResult,
  type EthCallParams,
  type EthCallResult,
  type RpcTransaction,
  type RpcTransactionReceipt,
  type RpcLog,
  type RpcBlock,
  isJsonRpcError,
  isJsonRpcSuccess,
} from './schemas/rpc.js'

// Metrics types (analytics events)
export {
	EVENT_TYPES,
	type EventType,
	type MetricsEvent,
	type MetricsBatch,
	type MetricsResponse,
} from './schemas/metrics.js'

// Utility functions
export {
  // Cache keys
  createCacheKey,
  hashParams,
  parseCacheKey,
  type CacheKeyOptions,
  // Auth (HMAC tokens)
  mintToken,
  verifyToken,
  verifyAndCheckToken,
  isTokenExpired,
  DEFAULT_TOKEN_TTL,
  type TokenPayload,
  // Hex utilities
  hexToBytes,
  bytesToHex,
  padHex,
  concatHex,
  sliceHex,
  hexLength,
  isZeroHex,
  hexEquals,
  numberToHex,
  hexToNumber,
  hexToBigInt,
  // Address utilities
  isValidAddress,
  checksumAddress,
  normalizeAddress,
  hasValidChecksum,
  addressEquals,
  padAddress,
  // IndexSupply query builders
  buildBlocksQuery,
  buildTxsQuery,
  buildLogsQuery,
  buildUserOpQuery,
  buildTxByHashQuery,
  buildBlockByNumberQuery,
  buildIndexSupplyRequest,
  type BlocksQueryParams,
  type TxsCursor,
  type TxsQueryParams,
  type LogsQueryParams,
  type UserOpQueryParams,
  type TxByHashQueryParams,
  type BlockByNumberQueryParams,
  type IndexSupplyRequest,
} from './utils/index.js'

// Test IDs for E2E testing
export {
  TEST_IDS,
  type TestId,
} from './test-ids.js'
