/**
 * JSON-RPC client for block/tx fetching.
 * Used by block processor to get new blocks.
 */

import type { Hex, RpcBlock, RpcTransaction } from '@devtool/shared'

export type RpcConfig = {
  rpcUrl: string
}

export type BlockWithTxs = {
  number: number
  hash: Hex
  parentHash: Hex
  timestamp: number
  gasUsed: bigint
  gasLimit: bigint
  transactions: RpcTransaction[]
}

type JsonRpcResponse<T> = {
  jsonrpc: '2.0'
  id: number
  result?: T
  error?: { code: number; message: string }
}

async function rpcCall<T>(
  config: RpcConfig,
  method: string,
  params: unknown[]
): Promise<T> {
  const response = await fetch(config.rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method,
      params,
    }),
  })

  if (!response.ok) {
    throw new Error(`RPC request failed: ${response.status}`)
  }

  const json = (await response.json()) as JsonRpcResponse<T>
  if (json.error) {
    throw new Error(`RPC error: ${json.error.message}`)
  }
  if (json.result === undefined) {
    throw new Error('RPC returned no result')
  }

  return json.result
}

/** Get current block number */
export async function getBlockNumber(config: RpcConfig): Promise<number> {
  const hex = await rpcCall<Hex>(config, 'eth_blockNumber', [])
  return Number(hex)
}

/** Get block by number with full transactions */
export async function getBlockByNumber(
  config: RpcConfig,
  blockNumber: number
): Promise<BlockWithTxs | null> {
  const hex = `0x${blockNumber.toString(16)}` as Hex
  const block = await rpcCall<RpcBlock | null>(config, 'eth_getBlockByNumber', [
    hex,
    true,
  ])

  if (!block) return null

  return {
    number: Number(block.number),
    hash: block.hash,
    parentHash: block.parentHash,
    timestamp: Number(block.timestamp),
    gasUsed: BigInt(block.gasUsed),
    gasLimit: BigInt(block.gasLimit),
    transactions: block.transactions.filter(
      (tx): tx is RpcTransaction => typeof tx !== 'string'
    ),
  }
}

/** Get block by hash with full transactions */
export async function getBlockByHash(
  config: RpcConfig,
  hash: Hex
): Promise<BlockWithTxs | null> {
  const block = await rpcCall<RpcBlock | null>(config, 'eth_getBlockByHash', [
    hash,
    true,
  ])

  if (!block) return null

  return {
    number: Number(block.number),
    hash: block.hash,
    parentHash: block.parentHash,
    timestamp: Number(block.timestamp),
    gasUsed: BigInt(block.gasUsed),
    gasLimit: BigInt(block.gasLimit),
    transactions: block.transactions.filter(
      (tx): tx is RpcTransaction => typeof tx !== 'string'
    ),
  }
}

/** Batch get multiple blocks by number */
export async function getBlocks(
  config: RpcConfig,
  blockNumbers: number[]
): Promise<(BlockWithTxs | null)[]> {
  if (blockNumbers.length === 0) return []

  const requests = blockNumbers.map((num, i) => ({
    jsonrpc: '2.0' as const,
    id: i,
    method: 'eth_getBlockByNumber',
    params: [`0x${num.toString(16)}`, true],
  }))

  const response = await fetch(config.rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requests),
  })

  if (!response.ok) {
    throw new Error(`RPC batch request failed: ${response.status}`)
  }

  const results = (await response.json()) as JsonRpcResponse<RpcBlock | null>[]

  // Sort by id to maintain order
  results.sort((a, b) => a.id - b.id)

  return results.map((r) => {
    if (r.error || !r.result) return null
    const block = r.result
    return {
      number: Number(block.number),
      hash: block.hash,
      parentHash: block.parentHash,
      timestamp: Number(block.timestamp),
      gasUsed: BigInt(block.gasUsed),
      gasLimit: BigInt(block.gasLimit),
      transactions: block.transactions.filter(
        (tx): tx is RpcTransaction => typeof tx !== 'string'
      ),
    }
  })
}

/** Get chain ID (should be 8453 for Base) */
export async function getChainId(config: RpcConfig): Promise<number> {
  const hex = await rpcCall<Hex>(config, 'eth_chainId', [])
  return Number(hex)
}
