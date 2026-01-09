/**
 * UserOperation utilities for EIP-4337 support.
 * Queries server-side API endpoints for UserOperation events.
 */

import type { Address, Hash } from '@devtool/shared';
import { decodeFunctionData, toHex } from 'viem';

/**
 * UserOperation data structure (EIP-4337 v0.7)
 */
export interface UserOperation {
	sender: Address;
	nonce: bigint;
	initCode: `0x${string}`;
	callData: `0x${string}`;
	accountGasLimits: `0x${string}`; // packed callGasLimit and verificationGasLimit
	preVerificationGas: bigint;
	gasFees: `0x${string}`; // packed maxPriorityFeePerGas and maxFeePerGas
	paymasterAndData: `0x${string}`;
	signature: `0x${string}`;
}

/**
 * UserOperation status
 */
export type UserOpStatus = 'pending' | 'included' | 'failed' | 'dropped';

/**
 * UserOperation info from chain
 */
export interface UserOpInfo {
	hash: Hash;
	status: UserOpStatus;
	sender: Address;
	nonce: bigint;
	entryPoint: Address;
	bundlerTxHash?: Hash;
	blockNumber?: bigint;
	timestamp?: Date;
	// Lifecycle phases
	validationGasUsed?: bigint;
	executionGasUsed?: bigint;
	actualGasCost?: bigint;
	success?: boolean;
	revertReason?: string;
	// Paymaster info
	paymaster?: Address;
	paymasterAndData?: `0x${string}`;
}

/**
 * Lifecycle step for UI display
 */
export interface LifecycleStep {
	name: string;
	status: 'success' | 'failed' | 'pending' | 'skipped';
	gasUsed?: bigint;
	error?: string;
}

// Known EntryPoint addresses for Base
const ENTRYPOINT_V06 = '0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789' as Address;
const ENTRYPOINT_V07 = '0x0000000071727De22E5E9d8BAf0edAc6f37da032' as Address;

type UserOpInfoWire = {
	hash: Hash;
	status: UserOpStatus;
	sender: Address;
	nonce: string;
	entryPoint: Address;
	bundlerTxHash?: Hash;
	blockNumber?: string;
	timestamp?: number;
	validationGasUsed?: string;
	executionGasUsed?: string;
	actualGasCost?: string;
	success?: boolean;
	revertReason?: string;
	paymaster?: Address;
	paymasterAndData?: `0x${string}`;
};

function parseUserOpInfoWire(data: UserOpInfoWire): UserOpInfo {
	return {
		hash: data.hash,
		status: data.status,
		sender: data.sender,
		nonce: BigInt(data.nonce),
		entryPoint: data.entryPoint,
		bundlerTxHash: data.bundlerTxHash,
		blockNumber: data.blockNumber ? BigInt(data.blockNumber) : undefined,
		timestamp: data.timestamp ? new Date(data.timestamp * 1000) : undefined,
		validationGasUsed: data.validationGasUsed ? BigInt(data.validationGasUsed) : undefined,
		executionGasUsed: data.executionGasUsed ? BigInt(data.executionGasUsed) : undefined,
		actualGasCost: data.actualGasCost ? BigInt(data.actualGasCost) : undefined,
		success: data.success,
		revertReason: data.revertReason,
		paymaster: data.paymaster,
		paymasterAndData: data.paymasterAndData,
	};
}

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
	const { keccak256, encodeAbiParameters, parseAbiParameters } = await import('viem');

	// Pack UserOp fields according to EIP-4337 v0.7 spec
	// hashUserOp = keccak256(pack(userOp))
	// pack includes: sender, nonce, hashInitCode, hashCallData, accountGasLimits,
	//                preVerificationGas, gasFees, hashPaymasterAndData
	const hashInitCode = keccak256(userOp.initCode);
	const hashCallData = keccak256(userOp.callData);
	const hashPaymasterAndData = keccak256(userOp.paymasterAndData);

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
	);

	const userOpHash = keccak256(packedUserOp);

	// Final hash = keccak256(abi.encode(userOpHash, entryPoint, chainId))
	// Per EIP-4337 spec, uses abi.encode (padded) not encodePacked
	const finalEncoded = encodeAbiParameters(parseAbiParameters('bytes32, address, uint256'), [
		userOpHash,
		entryPoint,
		BigInt(chainId),
	]);

	return keccak256(finalEncoded) as Hash;
}

/**
 * Check if a hash might be a UserOperation hash (heuristic)
 * UserOp hashes are not stored on-chain directly, but we can try to look them up
 */
export function isLikelyUserOpHash(hash: Hash): boolean {
	// UserOp hashes are 66 chars (0x + 64 hex)
	// Same format as tx hashes, but we could add additional heuristics
	return /^0x[a-fA-F0-9]{64}$/.test(hash);
}

/**
 * Fetch UserOperation info by hash.
 */
export async function fetchUserOpByHash(hash: Hash): Promise<UserOpInfo | null> {
	try {
		const res = await fetch(`/api/data/userop?hash=${hash}`);
		if (res.status === 404) return null;
		if (!res.ok) {
			const message = await res.text();
			throw new Error(message || 'Failed to fetch UserOperation');
		}
		const data = (await res.json()) as UserOpInfoWire | null;
		return data ? parseUserOpInfoWire(data) : null;
	} catch (err) {
		throw err instanceof Error ? err : new Error('Failed to fetch UserOperation');
	}
}

/**
 * Fetch UserOperations for a smart account address.
 */
export async function fetchUserOpsForAddress(address: Address, limit = 20): Promise<UserOpInfo[]> {
	try {
		const params = new URLSearchParams({
			sender: address,
			limit: String(limit),
		});
		const res = await fetch(`/api/data/userops?${params}`);
		if (!res.ok) {
			const message = await res.text();
			throw new Error(message || 'Failed to fetch UserOperations');
		}
		const data = (await res.json()) as UserOpInfoWire[];
		return Array.isArray(data) ? data.map(parseUserOpInfoWire) : [];
	} catch {
		return [];
	}
}

/**
 * Parse UserOperation from bundler transaction
 */
const ENTRYPOINT_ABI_V07 = [
	{
		type: 'function',
		name: 'handleOps',
		inputs: [
			{
				name: 'ops',
				type: 'tuple[]',
				components: [
					{ name: 'sender', type: 'address' },
					{ name: 'nonce', type: 'uint256' },
					{ name: 'initCode', type: 'bytes' },
					{ name: 'callData', type: 'bytes' },
					{ name: 'accountGasLimits', type: 'bytes32' },
					{ name: 'preVerificationGas', type: 'uint256' },
					{ name: 'gasFees', type: 'bytes32' },
					{ name: 'paymasterAndData', type: 'bytes' },
					{ name: 'signature', type: 'bytes' },
				],
			},
			{ name: 'beneficiary', type: 'address' },
		],
		outputs: [],
	},
] as const;

const ENTRYPOINT_ABI_V06 = [
	{
		type: 'function',
		name: 'handleOps',
		inputs: [
			{
				name: 'ops',
				type: 'tuple[]',
				components: [
					{ name: 'sender', type: 'address' },
					{ name: 'nonce', type: 'uint256' },
					{ name: 'initCode', type: 'bytes' },
					{ name: 'callData', type: 'bytes' },
					{ name: 'callGasLimit', type: 'uint256' },
					{ name: 'verificationGasLimit', type: 'uint256' },
					{ name: 'preVerificationGas', type: 'uint256' },
					{ name: 'maxFeePerGas', type: 'uint256' },
					{ name: 'maxPriorityFeePerGas', type: 'uint256' },
					{ name: 'paymasterAndData', type: 'bytes' },
					{ name: 'signature', type: 'bytes' },
				],
			},
			{ name: 'beneficiary', type: 'address' },
		],
		outputs: [],
	},
] as const;

function packUint128Pair(high: bigint, low: bigint): `0x${string}` {
	const packed = (high << 128n) | low;
	return toHex(packed, { size: 32 });
}

export function parseUserOpFromTx(
	calldata: `0x${string}`,
	entryPoint: Address
): UserOperation | null {
	const version = getEntryPointVersion(entryPoint);

	const decodeV07 = (): UserOperation | null => {
		try {
			const decoded = decodeFunctionData({
				abi: ENTRYPOINT_ABI_V07,
				data: calldata,
			});
			if (decoded.functionName !== 'handleOps') return null;
			const [ops] = decoded.args as [
				{
					readonly sender: Address;
					readonly nonce: bigint;
					readonly initCode: `0x${string}`;
					readonly callData: `0x${string}`;
					readonly accountGasLimits: `0x${string}`;
					readonly preVerificationGas: bigint;
					readonly gasFees: `0x${string}`;
					readonly paymasterAndData: `0x${string}`;
					readonly signature: `0x${string}`;
				}[],
			];
			const op = ops?.[0];
			if (!op) return null;
			return {
				sender: op.sender,
				nonce: op.nonce,
				initCode: op.initCode,
				callData: op.callData,
				accountGasLimits: op.accountGasLimits,
				preVerificationGas: op.preVerificationGas,
				gasFees: op.gasFees,
				paymasterAndData: op.paymasterAndData,
				signature: op.signature,
			};
		} catch {
			return null;
		}
	};

	const decodeV06 = (): UserOperation | null => {
		try {
			const decoded = decodeFunctionData({
				abi: ENTRYPOINT_ABI_V06,
				data: calldata,
			});
			if (decoded.functionName !== 'handleOps') return null;
			const [ops] = decoded.args as [
				{
					readonly sender: Address;
					readonly nonce: bigint;
					readonly initCode: `0x${string}`;
					readonly callData: `0x${string}`;
					readonly callGasLimit: bigint;
					readonly verificationGasLimit: bigint;
					readonly preVerificationGas: bigint;
					readonly maxFeePerGas: bigint;
					readonly maxPriorityFeePerGas: bigint;
					readonly paymasterAndData: `0x${string}`;
					readonly signature: `0x${string}`;
				}[],
			];
			const op = ops?.[0];
			if (!op) return null;
			return {
				sender: op.sender,
				nonce: op.nonce,
				initCode: op.initCode,
				callData: op.callData,
				accountGasLimits: packUint128Pair(op.verificationGasLimit, op.callGasLimit),
				preVerificationGas: op.preVerificationGas,
				gasFees: packUint128Pair(op.maxPriorityFeePerGas, op.maxFeePerGas),
				paymasterAndData: op.paymasterAndData,
				signature: op.signature,
			};
		} catch {
			return null;
		}
	};

	if (version === '0.7') return decodeV07();
	if (version === '0.6') return decodeV06();

	return decodeV07() ?? decodeV06();
}

/**
 * Build lifecycle steps from UserOp info
 */
export function buildLifecycleSteps(info: UserOpInfo): LifecycleStep[] {
	const steps: LifecycleStep[] = [];

	// Validation phase
	if (info.validationGasUsed !== undefined) {
		steps.push({
			name: 'Account Validation',
			status: info.success === false && !info.executionGasUsed ? 'failed' : 'success',
			gasUsed: info.validationGasUsed,
		});
	} else if (info.status === 'pending') {
		steps.push({
			name: 'Account Validation',
			status: 'pending',
		});
	}

	// Paymaster validation (if paymaster used)
	if (info.paymaster) {
		steps.push({
			name: 'Paymaster Validation',
			status: info.success === false && !info.executionGasUsed ? 'failed' : 'success',
		});
	}

	// Execution phase
	if (info.executionGasUsed !== undefined) {
		steps.push({
			name: 'Execution',
			status: info.success ? 'success' : 'failed',
			gasUsed: info.executionGasUsed,
			error: info.revertReason,
		});
	} else if (info.status === 'pending') {
		steps.push({
			name: 'Execution',
			status: 'pending',
		});
	} else if (info.status === 'dropped') {
		steps.push({
			name: 'Execution',
			status: 'skipped',
		});
	}

	// Post-op (if paymaster)
	if (info.paymaster && info.executionGasUsed !== undefined) {
		steps.push({
			name: 'Paymaster Post-Op',
			status: info.success ? 'success' : 'skipped',
		});
	}

	return steps;
}

/**
 * Get EntryPoint version from address
 */
export function getEntryPointVersion(address: Address): '0.6' | '0.7' | 'unknown' {
	const lower = address.toLowerCase();
	if (lower === ENTRYPOINT_V06.toLowerCase()) return '0.6';
	if (lower === ENTRYPOINT_V07.toLowerCase()) return '0.7';
	return 'unknown';
}
