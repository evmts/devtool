/**
 * EIP-4337 UserOperation types for account abstraction.
 * Based on ARCHITECTURE.md section 9 and EIP-4337 spec.
 */

import type { ExecutionResult } from './execution.js'
import type { Address, BlockNumber, Hash, Hex, Timestamp } from './common.js'

/**
 * UserOperation hash (keccak256 of packed UserOp).
 */
export type UserOpHash = Hash & { readonly __userOpHash: true }

/**
 * EIP-4337 UserOperation struct.
 * Pseudo-transaction for smart contract wallets.
 */
export type UserOperation = {
  /** Smart contract wallet address */
  readonly sender: Address
  /** Anti-replay nonce (managed by account) */
  readonly nonce: bigint
  /** Init code for deploying account (empty if account exists) */
  readonly initCode: Hex
  /** Data to execute on account */
  readonly callData: Hex
  /** Gas limit for main execution call */
  readonly callGasLimit: bigint
  /** Gas limit for signature verification */
  readonly verificationGasLimit: bigint
  /** Gas for pre-verification overhead */
  readonly preVerificationGas: bigint
  /** Maximum fee per gas unit */
  readonly maxFeePerGas: bigint
  /** Priority fee per gas unit */
  readonly maxPriorityFeePerGas: bigint
  /** Paymaster address + data (empty for self-sponsored) */
  readonly paymasterAndData: Hex
  /** Account signature */
  readonly signature: Hex
}

/**
 * Packed UserOperation for v0.7+ EntryPoint.
 * Uses packed gas fields and separate paymaster fields.
 */
export type PackedUserOperation = {
  readonly sender: Address
  readonly nonce: bigint
  readonly initCode: Hex
  readonly callData: Hex
  /** Packed: verificationGasLimit << 128 | callGasLimit */
  readonly accountGasLimits: Hex
  readonly preVerificationGas: bigint
  /** Packed: maxPriorityFeePerGas << 128 | maxFeePerGas */
  readonly gasFees: Hex
  readonly paymasterAndData: Hex
  readonly signature: Hex
}

/**
 * EntryPoint version.
 */
export type EntryPointVersion = '0.6' | '0.7'

/**
 * Known EntryPoint addresses.
 */
export const ENTRY_POINT_V06 = '0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789' as Address
export const ENTRY_POINT_V07 = '0x0000000071727De22E5E9d8BAf0edAc6f37da032' as Address

/**
 * UserOperationEvent from EntryPoint (indexed by userOpHash).
 */
export type UserOperationEvent = {
  readonly userOpHash: UserOpHash
  readonly sender: Address
  readonly paymaster: Address
  readonly nonce: bigint
  readonly success: boolean
  readonly actualGasCost: bigint
  readonly actualGasUsed: bigint
}

/**
 * UserOperation result with context.
 */
export type UserOpResult = {
  /** UserOp hash */
  readonly userOpHash: UserOpHash
  /** Original UserOperation */
  readonly userOp: UserOperation | PackedUserOperation
  /** Sender (smart wallet) address */
  readonly sender: Address
  /** Paymaster address (if sponsored) */
  readonly paymaster?: Address
  /** Factory address (if account was deployed) */
  readonly factory?: Address
  /** Bundler address */
  readonly bundler: Address
  /** Bundle transaction hash */
  readonly bundleTxHash: Hash
  /** Block containing the bundle */
  readonly blockNumber: BlockNumber
  /** Block timestamp */
  readonly timestamp: Timestamp
  /** Whether execution succeeded */
  readonly success: boolean
  /** Actual gas cost (wei) */
  readonly actualGasCost: bigint
  /** Actual gas used */
  readonly actualGasUsed: bigint
  /** EntryPoint address */
  readonly entryPoint: Address
  /** EntryPoint version */
  readonly entryPointVersion: EntryPointVersion
  /** Revert reason (if failed) */
  readonly revertReason?: string
  /** Index in bundle */
  readonly bundleIndex: number
}

/**
 * UserOp with full execution trace (for debugger).
 */
export type UserOpWithTrace = UserOpResult & {
  /** Execution result from Tevm replay */
  readonly execution?: ExecutionResult
}

/**
 * Request to fetch UserOp details.
 */
export type UserOpRequest = {
  readonly userOpHash: UserOpHash
}

/**
 * Request to list UserOps by sender.
 */
export type UserOpListRequest = {
  readonly sender?: Address
  readonly paymaster?: Address
  readonly bundler?: Address
  readonly limit?: number
  readonly offset?: number
}

/**
 * UserOp summary for lists.
 */
export type UserOpSummary = {
  readonly userOpHash: UserOpHash
  readonly sender: Address
  readonly paymaster?: Address
  readonly success: boolean
  readonly actualGasCost: bigint
  readonly timestamp: Timestamp
  readonly blockNumber: BlockNumber
  readonly bundleTxHash: Hash
  /** Decoded action name (e.g., "swap", "transfer") */
  readonly actionName?: string
}
