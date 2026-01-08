/**
 * Tevm block executor for extracting write-sets.
 * Executes transactions and tracks state changes.
 * Based on ARCHITECTURE.md section 5 and tevm.sh/llms.txt patterns.
 */

import type { Hex } from '@devtool/shared'
import type { BlockWithTxs } from './alchemy.js'
import { WriteSetBuilder } from './write-set.js'
import type { WriteSet } from '@devtool/shared'

/**
 * Configuration for block executor.
 */
export type ExecutorConfig = {
  /** Alchemy API key for forking state */
  alchemyApiKey: string
  /** Chain ID (8453 for Base) */
  chainId?: number
}

/**
 * Result of executing a block.
 */
export type BlockExecutionResult = {
  blockNumber: number
  blockHash: Hex
  writeSet: WriteSet
  txCount: number
/** Transactions that encountered processing errors (non-fatal) */
  errors: Array<{ txHash: Hex; error: string }>
}

/**
 * Extract write-set by executing block transactions.
 * Uses Tevm to replay transactions and track state changes.
 *
 * Note: This is a simplified implementation that tracks addresses
 * involved in transactions (from, to, contract creates).
 * Full state diff tracking would require Tevm's journal API.
 */
export async function executeBlock(
  _config: ExecutorConfig,
  block: BlockWithTxs
): Promise<BlockExecutionResult> {
  const builder = new WriteSetBuilder(block.number)
  const errors: Array<{ txHash: Hex; error: string }> = []

  // Track all addresses involved in transactions
  for (const tx of block.transactions) {
    try {
      // Track sender
      builder.addAddress(tx.from)

      // Track recipient (if not contract creation)
      if (tx.to) {
        builder.addAddress(tx.to)
      }

      // For contract creation, we'd need to compute the address
      // or get it from receipt - simplified for now
      if (!tx.to && tx.input && tx.input !== '0x') {
        // Contract creation - address would be derived from sender + nonce
        // For MVP, we track the sender which will be invalidated anyway
      }

      // Track addresses in access list (EIP-2930)
      if (tx.accessList) {
        for (const entry of tx.accessList) {
          builder.addAddress(entry.address)
        }
      }
    } catch (e) {
      errors.push({
        txHash: tx.hash,
        error: e instanceof Error ? e.message : String(e),
      })
    }
  }

  // Also track the block miner/coinbase (receives fees)
  // Base uses L2 block producer address
  // This would be in block.miner if we fetched it

  return {
    blockNumber: block.number,
    blockHash: block.hash,
    writeSet: builder.build(),
    txCount: block.transactions.length,
    errors,
  }
}

/**
 * Execute block with full Tevm state diff tracking.
 * This is the complete implementation using Tevm's EVM.
 *
 * Note: Requires tevm package. For MVP, we use the simplified
 * approach above. This function shows the intended pattern.
 */
export async function executeBlockWithTevm(
  config: ExecutorConfig,
  block: BlockWithTxs
): Promise<BlockExecutionResult> {
  // Deferred: Full Tevm integration
  // Would use createMemoryClient with fork mode:
  //
  // import { createMemoryClient, http } from 'tevm'
  //
  // const client = createMemoryClient({
  //   fork: {
  //     transport: http(`https://base-mainnet.g.alchemy.com/v2/${config.alchemyApiKey}`),
  //     blockTag: block.number - 1, // Fork from parent block
  //   },
  // })
  //
  // Then execute each tx and collect state changes via:
  // - client.tevmCall with tracing enabled
  // - or running transactions through the EVM with instrumented journal
  //
  // For now, use simplified execution
  return executeBlock(config, block)
}

/**
 * Compute contract address for CREATE opcode.
 * address = keccak256(rlp([sender, nonce]))[12:]
 *
 * @throws Not implemented - requires viem/ethers for proper computation
 */
export function computeContractAddress(
  _sender: Hex,
  _nonce: bigint
): Hex {
  // Full implementation would use viem:
  // import { getContractAddress } from 'viem'
  // return getContractAddress({ from: sender, nonce })
  throw new Error('computeContractAddress not implemented - add viem dependency')
}

/**
 * Compute contract address for CREATE2 opcode.
 * address = keccak256(0xff ++ sender ++ salt ++ keccak256(initCode))[12:]
 *
 * @throws Not implemented - requires viem/ethers for proper computation
 */
export function computeCreate2Address(
  _sender: Hex,
  _salt: Hex,
  _initCodeHash: Hex
): Hex {
  // Full implementation would use viem:
  // import { getCreate2Address } from 'viem'
  // return getCreate2Address({ from: sender, salt, bytecodeHash: initCodeHash })
  throw new Error('computeCreate2Address not implemented - add viem dependency')
}
