/**
 * UserOperation utilities for EIP-4337 support.
 * Queries IndexSupply for UserOperation events.
 */

import type { Hash, Address } from '@devtool/shared'

/**
 * UserOperation data structure (EIP-4337 v0.7)
 */
export interface UserOperation {
  sender: Address
  nonce: bigint
  initCode: `0x${string}`
  callData: `0x${string}`
  accountGasLimits: `0x${string}` // packed callGasLimit and verificationGasLimit
  preVerificationGas: bigint
  gasFees: `0x${string}` // packed maxPriorityFeePerGas and maxFeePerGas
  paymasterAndData: `0x${string}`
  signature: `0x${string}`
}

/**
 * UserOperation status
 */
export type UserOpStatus = 'pending' | 'included' | 'failed' | 'dropped'

/**
 * UserOperation info from chain
 */
export interface UserOpInfo {
  hash: Hash
  status: UserOpStatus
  sender: Address
  nonce: bigint
  entryPoint: Address
  bundlerTxHash?: Hash
  blockNumber?: bigint
  timestamp?: Date
  // Lifecycle phases
  validationGasUsed?: bigint
  executionGasUsed?: bigint
  actualGasCost?: bigint
  success?: boolean
  revertReason?: string
  // Paymaster info
  paymaster?: Address
  paymasterAndData?: `0x${string}`
}

/**
 * Lifecycle step for UI display
 */
export interface LifecycleStep {
  name: string
  status: 'success' | 'failed' | 'pending' | 'skipped'
  gasUsed?: bigint
  error?: string
}

// Known EntryPoint addresses for Base
const ENTRYPOINT_V06 = '0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789' as Address
const ENTRYPOINT_V07 = '0x0000000071727De22E5E9d8BAf0edAc6f37da032' as Address

// UserOperationEvent topic (same for v0.6 and v0.7)
const USER_OPERATION_EVENT_TOPIC = '0x49628fd1471006c1482da88028e9ce4dbb080b815c9b0344d39e5a8e6ec1419f'

/**
 * Compute UserOperation hash (EIP-4337 v0.7)
 * Uses keccak256 hash of packed UserOp fields + entryPoint + chainId
 *
 * NOTE: This implementation requires viem to be available.
 * In browser context, use the tevm worker which has proper crypto support.
 */
export async function computeUserOpHash(
  userOp: UserOperation,
  entryPoint: Address,
  chainId: number
): Promise<Hash> {
  // Dynamic import viem for keccak256 and encodePacked
  const { keccak256, encodePacked, encodeAbiParameters, parseAbiParameters } = await import('viem')

  // Pack UserOp fields according to EIP-4337 v0.7 spec
  // hashUserOp = keccak256(pack(userOp))
  // pack includes: sender, nonce, hashInitCode, hashCallData, accountGasLimits,
  //                preVerificationGas, gasFees, hashPaymasterAndData
  const hashInitCode = keccak256(userOp.initCode)
  const hashCallData = keccak256(userOp.callData)
  const hashPaymasterAndData = keccak256(userOp.paymasterAndData)

  const packedUserOp = encodeAbiParameters(
    parseAbiParameters('address, uint256, bytes32, bytes32, bytes32, uint256, bytes32, bytes32'),
    [
      userOp.sender,
      userOp.nonce,
      hashInitCode,
      hashCallData,
      userOp.accountGasLimits as `0x${string}`,
      userOp.preVerificationGas,
      userOp.gasFees as `0x${string}`,
      hashPaymasterAndData,
    ]
  )

  const userOpHash = keccak256(packedUserOp)

  // Final hash = keccak256(abi.encode(userOpHash, entryPoint, chainId))
  // Per EIP-4337 spec, uses abi.encode (padded) not encodePacked
  const finalEncoded = encodeAbiParameters(
    parseAbiParameters('bytes32, address, uint256'),
    [userOpHash, entryPoint, BigInt(chainId)]
  )

  return keccak256(finalEncoded) as Hash
}

/**
 * Check if a hash might be a UserOperation hash (heuristic)
 * UserOp hashes are not stored on-chain directly, but we can try to look them up
 */
export function isLikelyUserOpHash(hash: Hash): boolean {
  // UserOp hashes are 66 chars (0x + 64 hex)
  // Same format as tx hashes, but we could add additional heuristics
  return /^0x[a-fA-F0-9]{64}$/.test(hash)
}

/**
 * Fetch UserOperation info by hash from IndexSupply
 * TODO: Implement actual IndexSupply query
 */
export async function fetchUserOpByHash(hash: Hash): Promise<UserOpInfo | null> {
  // This would query IndexSupply for UserOperationEvent logs
  // matching the userOpHash field
  console.log('Fetching UserOp:', hash)

  // Mock implementation - replace with actual API call
  return null
}

/**
 * Fetch UserOperations for a smart account address
 * TODO: Implement actual IndexSupply query
 */
export async function fetchUserOpsForAddress(
  address: Address,
  limit = 20
): Promise<UserOpInfo[]> {
  console.log('Fetching UserOps for address:', address, 'limit:', limit)

  // Query IndexSupply for UserOperationEvent logs where sender = address
  // This would be: logs where topic0 = USER_OPERATION_EVENT_TOPIC and indexed sender = address
  return []
}

/**
 * Parse UserOperation from bundler transaction
 */
export function parseUserOpFromTx(
  calldata: `0x${string}`,
  _entryPoint: Address
): UserOperation | null {
  // Parse handleOps calldata to extract UserOperation
  // The calldata format is:
  // handleOps(UserOperation[] calldata ops, address payable beneficiary)
  console.log('Parsing UserOp from calldata length:', calldata.length)

  // This requires ABI decoding - simplified placeholder
  return null
}

/**
 * Build lifecycle steps from UserOp info
 */
export function buildLifecycleSteps(info: UserOpInfo): LifecycleStep[] {
  const steps: LifecycleStep[] = []

  // Validation phase
  if (info.validationGasUsed !== undefined) {
    steps.push({
      name: 'Account Validation',
      status: info.success === false && !info.executionGasUsed ? 'failed' : 'success',
      gasUsed: info.validationGasUsed,
    })
  } else if (info.status === 'pending') {
    steps.push({
      name: 'Account Validation',
      status: 'pending',
    })
  }

  // Paymaster validation (if paymaster used)
  if (info.paymaster) {
    steps.push({
      name: 'Paymaster Validation',
      status: info.success === false && !info.executionGasUsed ? 'failed' : 'success',
    })
  }

  // Execution phase
  if (info.executionGasUsed !== undefined) {
    steps.push({
      name: 'Execution',
      status: info.success ? 'success' : 'failed',
      gasUsed: info.executionGasUsed,
      error: info.revertReason,
    })
  } else if (info.status === 'pending') {
    steps.push({
      name: 'Execution',
      status: 'pending',
    })
  } else if (info.status === 'dropped') {
    steps.push({
      name: 'Execution',
      status: 'skipped',
    })
  }

  // Post-op (if paymaster)
  if (info.paymaster && info.executionGasUsed !== undefined) {
    steps.push({
      name: 'Paymaster Post-Op',
      status: info.success ? 'success' : 'skipped',
    })
  }

  return steps
}

/**
 * Get EntryPoint version from address
 */
export function getEntryPointVersion(address: Address): '0.6' | '0.7' | 'unknown' {
  const lower = address.toLowerCase()
  if (lower === ENTRYPOINT_V06.toLowerCase()) return '0.6'
  if (lower === ENTRYPOINT_V07.toLowerCase()) return '0.7'
  return 'unknown'
}
