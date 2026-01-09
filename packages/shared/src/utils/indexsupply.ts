/**
 * IndexSupply query builders.
 * All queries are templated - no raw SQL from client.
 * Based on IndexSupply API docs: https://www.indexsupply.net/docs
 */

import type { Address, Hash } from '../schemas/common.js'

/** Base chain ID */
const BASE_CHAIN_ID = 8453

/**
 * Escape SQL string value to prevent injection.
 * Uses single quote escaping (double single quotes).
 */
function escapeString(value: string): string {
  if (typeof value !== 'string') {
    throw new Error('Expected string value for escaping')
  }
  return value.replace(/'/g, "''")
}

/**
 * Escape hex value (address/hash).
 * Validates format and lowercases.
 */
function escapeHex(value: string): string {
  if (!/^0x[0-9a-fA-F]*$/.test(value)) {
    throw new Error(`Invalid hex value: ${value}`)
  }
  return value.toLowerCase()
}

/**
 * Validate and escape number.
 */
function escapeNumber(value: number): string {
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    throw new Error(`Invalid number: ${value}`)
  }
  return String(value)
}

/**
 * Validate limit (1-1000)
 */
function validateLimit(limit: number): number {
  if (!Number.isInteger(limit) || limit < 1 || limit > 1000) {
    throw new Error(`Limit must be 1-1000, got: ${limit}`)
  }
  return limit
}

export interface BlocksQueryParams {
  /** Max rows to return (1-1000) */
  limit: number
  /** Start after this block number */
  cursor?: number
  /** Chain ID (default: Base 8453) */
  chainId?: number
}

/**
 * Build query for blocks list.
 * Returns blocks in descending order.
 */
export function buildBlocksQuery(params: BlocksQueryParams): string {
  const { limit, cursor, chainId = BASE_CHAIN_ID } = params
  const safeLimit = validateLimit(limit)
  const safeChain = escapeNumber(chainId)

  let query = `SELECT num, hash, timestamp, gas_used, gas_limit, base_fee_per_gas, tx_count
FROM blocks
WHERE chain = ${safeChain}`

  if (cursor !== undefined) {
    query += ` AND num < ${escapeNumber(cursor)}`
  }

  query += `
ORDER BY num DESC
LIMIT ${safeLimit}`

  return query
}

export interface TxsCursor {
  /** Block number */
  blockNum: number
  /** Transaction index within block */
  txIdx: number
}

export interface TxsQueryParams {
  /** Filter by block number */
  blockNumber?: number
  /** Filter by from/to address */
  address?: Address
  /** Max rows to return (1-1000) */
  limit: number
  /** Composite cursor for pagination (block_num, tx_idx) */
  cursor?: TxsCursor
  /** Chain ID (default: Base 8453) */
  chainId?: number
}

/**
 * Build query for transactions list.
 */
export function buildTxsQuery(params: TxsQueryParams): string {
  const { blockNumber, address, limit, cursor, chainId = BASE_CHAIN_ID } = params
  const safeLimit = validateLimit(limit)
  const safeChain = escapeNumber(chainId)

  let query = `SELECT hash, block_num, tx_idx, "from", "to", value, gas, gas_price, input, nonce
FROM txs
WHERE chain = ${safeChain}`

  if (blockNumber !== undefined) {
    query += ` AND block_num = ${escapeNumber(blockNumber)}`
  }

  if (address) {
    const safeAddr = escapeHex(address)
    query += ` AND ("from" = '${safeAddr}' OR "to" = '${safeAddr}')`
  }

  if (cursor !== undefined) {
    // Composite cursor for correct pagination across blocks
    const safeBlockNum = escapeNumber(cursor.blockNum)
    const safeTxIdx = escapeNumber(cursor.txIdx)
    query += ` AND (block_num < ${safeBlockNum} OR (block_num = ${safeBlockNum} AND tx_idx < ${safeTxIdx}))`
  }

  query += `
ORDER BY block_num DESC, tx_idx DESC
LIMIT ${safeLimit}`

  return query
}

export interface LogsQueryParams {
  /** Filter by contract address */
  address?: Address
  /** Filter by indexed topics (topic0, topic1, etc.) */
  topics?: (string | null)[]
  /** Start block (inclusive) */
  fromBlock: number
  /** End block (inclusive) */
  toBlock: number
  /** Max rows (1-1000) */
  limit?: number
  /** Chain ID (default: Base 8453) */
  chainId?: number
}

/**
 * Build query for event logs.
 */
export function buildLogsQuery(params: LogsQueryParams): string {
  const {
    address,
    topics,
    fromBlock,
    toBlock,
    limit = 100,
    chainId = BASE_CHAIN_ID,
  } = params

  const safeLimit = validateLimit(limit)
  const safeChain = escapeNumber(chainId)
  const safeFrom = escapeNumber(fromBlock)
  const safeTo = escapeNumber(toBlock)

  let query = `SELECT address, topic0, topic1, topic2, topic3, data, block_num, tx_idx, log_idx, tx_hash
FROM logs
WHERE chain = ${safeChain}
  AND block_num >= ${safeFrom}
  AND block_num <= ${safeTo}`

  if (address) {
    query += `
  AND address = '${escapeHex(address)}'`
  }

  if (topics) {
    for (let i = 0; i < topics.length && i < 4; i++) {
      const topic = topics[i]
      if (topic !== null && topic !== undefined) {
        query += `
  AND topic${i} = '${escapeHex(topic)}'`
      }
    }
  }

  query += `
ORDER BY block_num DESC, tx_idx DESC, log_idx DESC
LIMIT ${safeLimit}`

  return query
}

// EntryPoint v0.6 and v0.7 UserOperationEvent topic0
const USER_OP_EVENT_TOPIC_V06 = '0x49628fd1471006c1482da88028e9ce4dbb080b815c9b0344d39e5a8e6ec1419f'
const USER_OP_EVENT_TOPIC_V07 = '0x49628fd1471006c1482da88028e9ce4dbb080b815c9b0344d39e5a8e6ec1419f'

// EntryPoint addresses
const ENTRY_POINT_V06 = '0x5ff137d4b0fdcd49dca30c7cf57e578a026d2789'
const ENTRY_POINT_V07 = '0x0000000071727de22e5e9d8baf0edac6f37da032'

export interface UserOpQueryParams {
  /** Filter by userOpHash (topic1) */
  userOpHash?: Hash
  /** Filter by sender (topic2) */
  sender?: Address
  /** Start block (inclusive) */
  fromBlock?: number
  /** End block (inclusive) */
  toBlock?: number
  /** Max rows (1-1000) */
  limit?: number
  /** Chain ID (default: Base 8453) */
  chainId?: number
}

/**
 * Build query for EIP-4337 UserOperationEvent logs.
 * Queries both EntryPoint v0.6 and v0.7.
 */
export function buildUserOpQuery(params: UserOpQueryParams): string {
  const {
    userOpHash,
    sender,
    fromBlock,
    toBlock,
    limit = 100,
    chainId = BASE_CHAIN_ID,
  } = params

  const safeLimit = validateLimit(limit)
  const safeChain = escapeNumber(chainId)

  let query = `SELECT address, topic0, topic1, topic2, topic3, data, block_num, tx_idx, log_idx, tx_hash
FROM logs
WHERE chain = ${safeChain}
  AND (address = '${ENTRY_POINT_V06}' OR address = '${ENTRY_POINT_V07}')
  AND topic0 = '${USER_OP_EVENT_TOPIC_V06}'`

  if (fromBlock !== undefined) {
    query += `
  AND block_num >= ${escapeNumber(fromBlock)}`
  }

  if (toBlock !== undefined) {
    query += `
  AND block_num <= ${escapeNumber(toBlock)}`
  }

  if (userOpHash) {
    // userOpHash is topic1 (padded to 32 bytes)
    const paddedHash = escapeHex(userOpHash)
    query += `
  AND topic1 = '${paddedHash}'`
  }

  if (sender) {
    // sender is topic2 (padded to 32 bytes)
    const paddedSender = `0x${escapeHex(sender).slice(2).padStart(64, '0')}`
    query += `
  AND topic2 = '${paddedSender}'`
  }

  query += `
ORDER BY block_num DESC, tx_idx DESC, log_idx DESC
LIMIT ${safeLimit}`

  return query
}

export interface TxByHashQueryParams {
  /** Transaction hash */
  hash: Hash
  /** Chain ID (default: Base 8453) */
  chainId?: number
}

/**
 * Build query for single transaction by hash.
 */
export function buildTxByHashQuery(params: TxByHashQueryParams): string {
  const { hash, chainId = BASE_CHAIN_ID } = params
  const safeChain = escapeNumber(chainId)
  const safeHash = escapeHex(hash)

  return `SELECT hash, block_num, tx_idx, "from", "to", value, gas, gas_price, input, nonce
FROM txs
WHERE chain = ${safeChain}
  AND hash = '${safeHash}'
LIMIT 1`
}

export interface BlockByNumberQueryParams {
  /** Block number */
  blockNumber: number
  /** Chain ID (default: Base 8453) */
  chainId?: number
}

/**
 * Build query for single block by number.
 */
export function buildBlockByNumberQuery(params: BlockByNumberQueryParams): string {
  const { blockNumber, chainId = BASE_CHAIN_ID } = params
  const safeChain = escapeNumber(chainId)
  const safeNum = escapeNumber(blockNumber)

  return `SELECT num, hash, parent_hash, timestamp, gas_used, gas_limit, base_fee_per_gas, tx_count, miner
FROM blocks
WHERE chain = ${safeChain}
  AND num = ${safeNum}
LIMIT 1`
}

/**
 * IndexSupply API request structure.
 */
export interface IndexSupplyRequest {
  query: string
  signatures?: string[]
  cursor?: string
}

/**
 * Build IndexSupply API request body.
 */
export function buildIndexSupplyRequest(
  query: string,
  signatures?: string[],
  cursor?: string
): IndexSupplyRequest {
  return {
    query,
    ...(signatures && { signatures }),
    ...(cursor && { cursor }),
  }
}
