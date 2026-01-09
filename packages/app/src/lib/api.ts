/**
 * API fetch wrappers for explorer data.
 * All data flows through SW for caching.
 * IndexSupply queries are server-side only (via /api/data endpoint).
 */

import type { Address, Hash, Hex } from '@devtool/shared'

/** Block from IndexSupply response */
export interface Block {
  number: number
  hash: Hex
  timestamp: number
  gasUsed: bigint
  gasLimit: bigint
  baseFeePerGas: bigint | null
  txCount: number
  parentHash?: Hex
  miner?: Address
}

/** Block wire format (JSON-serializable) */
export interface BlockWire {
  num: number
  hash: string
  timestamp: number
  gas_used: string
  gas_limit: string
  base_fee_per_gas: string | null
  tx_count: number
  parent_hash?: string
  miner?: string
}

/** Transaction from IndexSupply response */
export interface Transaction {
  hash: Hash
  blockNumber: number
  txIndex: number
  from: Address
  to: Address | null
  value: bigint
  gas: bigint
  gasPrice: bigint
  input: Hex
  nonce: number
}

/** Transaction wire format (JSON-serializable) */
export interface TxWire {
  hash: string
  block_num: number
  tx_idx: number
  from: string
  to: string | null
  value: string
  gas: string
  gas_price: string
  input: string
  nonce: number
}

/** Parse block from wire format */
function parseBlock(wire: BlockWire): Block {
  return {
    number: wire.num,
    hash: wire.hash as Hex,
    timestamp: wire.timestamp,
    gasUsed: BigInt(wire.gas_used),
    gasLimit: BigInt(wire.gas_limit),
    baseFeePerGas: wire.base_fee_per_gas ? BigInt(wire.base_fee_per_gas) : null,
    txCount: wire.tx_count,
    parentHash: wire.parent_hash as Hex | undefined,
    miner: wire.miner as Address | undefined,
  }
}

/** Parse transaction from wire format */
function parseTx(wire: TxWire): Transaction {
  return {
    hash: wire.hash as Hash,
    blockNumber: wire.block_num,
    txIndex: wire.tx_idx,
    from: wire.from as Address,
    to: wire.to ? (wire.to as Address) : null,
    value: BigInt(wire.value),
    gas: BigInt(wire.gas),
    gasPrice: BigInt(wire.gas_price),
    input: wire.input as Hex,
    nonce: wire.nonce,
  }
}

/** API response wrapper */
interface ApiResponse<T> {
  data?: T
  error?: string
}

/** Get base URL for API requests (browser-only) */
function getBaseUrl(): string {
  if (typeof window === 'undefined') {
    throw new Error('API fetch is browser-only')
  }
  return window.location.origin
}

/** Fetch wrapper with error handling */
async function apiFetch<T>(
  endpoint: string,
  params?: Record<string, string | number>
): Promise<ApiResponse<T>> {
  const url = new URL(endpoint, getBaseUrl())
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, String(value))
    }
  }

  try {
    const res = await fetch(url.toString())
    if (!res.ok) {
      const text = await res.text()
      return { error: text || `HTTP ${res.status}` }
    }
    const data = await res.json()
    return { data }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Network error' }
  }
}

/**
 * Fetch latest blocks.
 * Routes through /api/data/blocks endpoint.
 */
export async function fetchBlocks(
  cursor?: string,
): Promise<ApiResponse<{ blocks: Block[]; next?: string; prev?: string }>> {
  const params: Record<string, string> = {};
  if (cursor) {
    params.cursor = cursor;
  }

  const res = await apiFetch<{
    blocks: BlockWire[];
    next: string;
    prev: string;
  }>('/api/data/blocks', params);
  if (res.error || !res.data) {
    return { error: res.error };
  }

  return {
    data: {
      blocks: res.data.blocks.map(parseBlock),
      next: res.data.next,
      prev: res.data.prev,
    },
  };
}

/**
 * Fetch single block by number.
 */
export async function fetchBlock(
  blockNumber: number
): Promise<ApiResponse<Block>> {
  const res = await apiFetch<BlockWire[]>('/api/data/block', { number: blockNumber })
  if (res.error || !res.data) return { error: res.error }

  if (res.data.length === 0) {
    return { error: 'Block not found' }
  }

  return { data: parseBlock(res.data[0]) }
}

/**
 * Fetch latest transactions.
 * Routes through /api/data/txs endpoint.
 */
export async function fetchTransactions(
  limit = 10,
  blockNumber?: number,
  cursor?: { blockNum: number; txIdx: number }
): Promise<ApiResponse<Transaction[]>> {
  const params: Record<string, string | number> = { limit }
  if (blockNumber !== undefined) params.block = blockNumber
  if (cursor) {
    params.cursor_block = cursor.blockNum
    params.cursor_idx = cursor.txIdx
  }

  const res = await apiFetch<TxWire[]>('/api/data/txs', params)
  if (res.error || !res.data) return { error: res.error }

  return { data: res.data.map(parseTx) }
}

/**
 * Fetch single transaction by hash.
 */
export async function fetchTransaction(
  hash: Hash
): Promise<ApiResponse<Transaction>> {
  const res = await apiFetch<TxWire[]>('/api/data/tx', { hash })
  if (res.error || !res.data) return { error: res.error }

  if (res.data.length === 0) {
    return { error: 'Transaction not found' }
  }

  return { data: parseTx(res.data[0]) }
}

/** Format timestamp as relative time */
export function formatAge(timestamp: number): string {
  const now = Math.floor(Date.now() / 1000)
  const diff = now - timestamp

  if (diff < 0) return 'just now'
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

/** Format gas used as percentage */
export function formatGasPercent(used: bigint, limit: bigint): string {
  if (limit === 0n) return '0%'
  const percent = (used * 100n) / limit
  return `${percent}%`
}

/** Format wei value as ETH using bigint math for precision */
export function formatEth(wei: bigint, decimals = 4): string {
  if (wei === 0n) return '0'
  if (decimals <= 0) return (wei / 1000000000000000000n).toString()

  const WEI_PER_ETH = 1000000000000000000n // 1e18
  const whole = wei / WEI_PER_ETH
  const remainder = wei % WEI_PER_ETH

  if (remainder === 0n) {
    return whole.toString()
  }

  // Scale remainder to get decimal places
  const scale = 10n ** BigInt(decimals)
  const fractional = (remainder * scale) / WEI_PER_ETH

  if (fractional === 0n) {
    if (whole === 0n) return `<0.${'0'.repeat(decimals - 1)}1`
    return whole.toString()
  }

  const fracStr = fractional.toString().padStart(decimals, '0')
  // Trim trailing zeros
  const trimmed = fracStr.replace(/0+$/, '')

  return `${whole}.${trimmed}`
}

/** Shorten hash for display */
export function shortenHash(hash: string, chars = 6): string {
  if (hash.length <= chars * 2 + 2) return hash
  return `${hash.slice(0, chars + 2)}...${hash.slice(-chars)}`
}

/** Shorten address for display */
export function shortenAddress(address: string): string {
  return shortenHash(address, 4)
}
