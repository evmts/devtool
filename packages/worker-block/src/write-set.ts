/**
 * Write-set extraction from Tevm execution results.
 * Extracts addresses that had state changes (SSTORE, balance, code).
 * Used for coarse invalidation per ARCHITECTURE.md section 5.
 */

import type { Address, Hex, WriteSet } from '@devtool/shared'
import { toAddress, asBlockNumber } from '@devtool/shared'

/**
 * State diff from Tevm execution.
 * Maps address -> changes.
 */
export type StateDiff = Map<
  Hex,
  {
    balance?: { from: bigint; to: bigint }
    nonce?: { from: bigint; to: bigint }
    code?: { from: Hex; to: Hex }
    storage?: Map<Hex, { from: Hex; to: Hex }>
  }
>

/**
 * Extract write-set (addresses with state changes) from state diff.
 * Only includes addresses that actually changed.
 */
export function extractWriteSet(
  blockNumber: number,
  stateDiff: StateDiff
): WriteSet {
  const addresses: Address[] = []

  for (const [addr, changes] of stateDiff) {
    let hasWrite = false

    // Check balance change
    if (changes.balance && changes.balance.from !== changes.balance.to) {
      hasWrite = true
    }

    // Check nonce change
    if (changes.nonce && changes.nonce.from !== changes.nonce.to) {
      hasWrite = true
    }

    // Check code change
    if (changes.code && changes.code.from !== changes.code.to) {
      hasWrite = true
    }

    // Check storage changes
    if (changes.storage) {
      for (const [, slotChange] of changes.storage) {
        if (slotChange.from !== slotChange.to) {
          hasWrite = true
          break
        }
      }
    }

    if (hasWrite) {
      addresses.push(normalizeAddress(addr))
    }
  }

  return {
    block: asBlockNumber(blockNumber),
    addresses,
  }
}

/**
 * Extract addresses from transaction traces.
 * Simpler approach: track all addresses involved in execution.
 */
export function extractAddressesFromTrace(
  blockNumber: number,
  addressSet: Set<Hex>
): WriteSet {
  return {
    block: asBlockNumber(blockNumber),
    addresses: Array.from(addressSet).map(normalizeAddress),
  }
}

/**
 * Merge multiple write-sets into one.
 * Used when processing multiple transactions in a block.
 */
export function mergeWriteSets(writeSets: WriteSet[]): WriteSet {
  const first = writeSets[0]
  if (!first) {
    throw new Error('Cannot merge empty write-sets')
  }

  const blockNumber = first.block
  const addressSet = new Set<Address>()

  for (const ws of writeSets) {
    if (ws.block !== blockNumber) {
      throw new Error('Cannot merge write-sets from different blocks')
    }
    for (const addr of ws.addresses) {
      addressSet.add(addr)
    }
  }

  return {
    block: blockNumber,
    addresses: Array.from(addressSet),
  }
}

/**
 * Create empty write-set for a block (no state changes).
 */
export function emptyWriteSet(blockNumber: number): WriteSet {
  return {
    block: asBlockNumber(blockNumber),
    addresses: [],
  }
}

/**
 * Normalize address to checksummed format.
 */
function normalizeAddress(addr: Hex): Address {
  // Ensure lowercase for consistent comparison
  const lower = addr.toLowerCase() as `0x${string}`
  return toAddress(lower)
}

/**
 * State change tracker for accumulating writes during block execution.
 */
export class WriteSetBuilder {
  private blockNumber: number
  private addresses = new Set<string>()

  constructor(blockNumber: number) {
    this.blockNumber = blockNumber
  }

  /** Track address that had state written */
  addAddress(addr: Hex): void {
    this.addresses.add(addr.toLowerCase())
  }

  /** Track multiple addresses */
  addAddresses(addrs: Hex[]): void {
    for (const addr of addrs) {
      this.addAddress(addr)
    }
  }

  /** Build final write-set */
  build(): WriteSet {
    return {
      block: asBlockNumber(this.blockNumber),
      addresses: Array.from(this.addresses).map(
        (a) => toAddress(a as `0x${string}`)
      ),
    }
  }

  /** Check if any writes recorded */
  get isEmpty(): boolean {
    return this.addresses.size === 0
  }

  /** Get count of unique addresses */
  get size(): number {
    return this.addresses.size
  }
}
