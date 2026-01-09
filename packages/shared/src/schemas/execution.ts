/**
 * Execution types for Tevm simulation, replay, and debugging.
 * Based on ARCHITECTURE.md section 8 + Tevm CallResult patterns.
 */

import type { Address, BlockNumber, Hash, Hex, Timestamp } from './common.js';
import type { Abi, AbiItem } from './contract.js';

/**
 * EVM opcode for step traces.
 */
export type Opcode = string;

/**
 * Call type for trace entries.
 */
export type CallType = 'CALL' | 'STATICCALL' | 'DELEGATECALL' | 'CALLCODE' | 'CREATE' | 'CREATE2';

/**
 * Single step in EVM execution (for debugger).
 * Virtualized rendering required for large traces.
 */
export type TraceStep = {
	/** Step index in trace */
	readonly index: number;
	/** Program counter */
	readonly pc: number;
	/** EVM opcode name */
	readonly op: Opcode;
	/** Gas remaining before step */
	readonly gas: bigint;
	/** Gas cost of this step */
	readonly gasCost: bigint;
	/** Call depth (0 = top-level) */
	readonly depth: number;
	/** Contract address executing this step (runtime code address) */
	readonly address?: Address;
	/** Stack state (top of stack first) */
	readonly stack: readonly Hex[];
	/** Memory state (may be truncated for large memory) */
	readonly memory?: Hex;
	/** Storage reads/writes at this step */
	readonly storage?: Readonly<Record<Hex, Hex>>;
	/** Return data from previous call */
	readonly returnData?: Hex;
	/** Error at this step */
	readonly error?: string;
	/** Source mapping info (if available) */
	readonly sourceMap?: SourceLocation;
};

/**
 * Source location for debugger.
 */
export type SourceLocation = {
	/** Source file path/name */
	readonly file: string;
	/** Start byte offset */
	readonly start: number;
	/** Length in bytes */
	readonly length: number;
	/** Line number (1-indexed) */
	readonly line?: number;
	/** Column number (0-indexed) */
	readonly column?: number;
	/** Jump type */
	readonly jump?: 'i' | 'o' | '-';
};

/**
 * Single call in the call tree.
 * Children array enables tree rendering.
 */
export type CallTrace = {
	/** Call type */
	readonly type: CallType;
	/** Caller address */
	readonly from: Address;
	/** Callee address (undefined for CREATE) */
	readonly to?: Address;
	/** Input data (calldata or init code) */
	readonly input: Hex;
	/** Output data (return data or deployed bytecode) */
	readonly output?: Hex;
	/** Value transferred in wei */
	readonly value: bigint;
	/** Gas provided to call */
	readonly gas: bigint;
	/** Gas actually used */
	readonly gasUsed: bigint;
	/** Error message if call reverted/failed */
	readonly error?: string;
	/** Revert reason (decoded if possible) */
	readonly revertReason?: string;
	/** Nested calls */
	readonly children: readonly CallTrace[];
	/** Depth in call tree (0 = top-level) */
	readonly depth: number;
	/** Address created (for CREATE/CREATE2) */
	readonly createdAddress?: Address;
	/** Step indices this call spans (for linking to step trace) */
	readonly stepRange?: { start: number; end: number };
	/** Decoded function name (if ABI available) */
	readonly functionName?: string;
	/** Decoded function args (if ABI available) */
	readonly decodedInput?: DecodedCallData;
	/** Decoded return value (if ABI available) */
	readonly decodedOutput?: readonly DecodedValue[];
};

/**
 * Decoded function call data.
 */
export type DecodedCallData = {
	readonly functionName: string;
	readonly args: readonly DecodedValue[];
};

/**
 * Decoded value with type info.
 */
export type DecodedValue = {
	readonly name?: string;
	readonly type: string;
	readonly value: unknown;
};

/**
 * Event log emitted during execution.
 */
export type EventLog = {
	/** Contract that emitted the event */
	readonly address: Address;
	/** Raw topics */
	readonly topics: readonly Hex[];
	/** Raw data */
	readonly data: Hex;
	/** Log index in transaction */
	readonly logIndex: number;
	/** Decoded event name (if ABI available) */
	readonly eventName?: string;
	/** Decoded event args (if ABI available) */
	readonly decodedArgs?: readonly DecodedValue[];
	/** ABI item used for decoding */
	readonly abiItem?: AbiItem;
};

/**
 * Storage slot change.
 */
export type StorageChange = {
	readonly address: Address;
	readonly slot: Hex;
	readonly oldValue: Hex;
	readonly newValue: Hex;
};

/**
 * Balance change.
 */
export type BalanceChange = {
	readonly address: Address;
	readonly oldBalance: bigint;
	readonly newBalance: bigint;
	readonly reason: 'transfer' | 'gas' | 'reward' | 'selfdestruct' | 'other';
};

/**
 * Nonce change.
 */
export type NonceChange = {
	readonly address: Address;
	readonly oldNonce: bigint;
	readonly newNonce: bigint;
};

/**
 * Code change (contract deployment/selfdestruct).
 */
export type CodeChange = {
	readonly address: Address;
	readonly oldCode: Hex;
	readonly newCode: Hex;
};

/**
 * All state changes from execution.
 */
export type StateChanges = {
	readonly storage: readonly StorageChange[];
	readonly balances: readonly BalanceChange[];
	readonly nonces: readonly NonceChange[];
	readonly code: readonly CodeChange[];
};

/**
 * Execution status.
 */
export type ExecutionStatus = 'success' | 'revert' | 'error';

/**
 * Complete execution result from Tevm.
 * This is the canonical schema consumed by UI.
 */
export type ExecutionResult = {
	/** Execution status */
	readonly status: ExecutionStatus;
	/** Raw return data */
	readonly returnData: Hex;
	/** Decoded return value (if ABI available) */
	readonly decodedReturn?: readonly DecodedValue[];
	/** Revert reason (if reverted) */
	readonly revertReason?: string;
	/** Error message (if error) */
	readonly error?: string;
	/** Total gas used */
	readonly gasUsed: bigint;
	/** Gas refunded */
	readonly gasRefund?: bigint;
	/** Call tree (calls-only view) */
	readonly callTrace: CallTrace;
	/** Event logs emitted */
	readonly logs: readonly EventLog[];
	/** State changes */
	readonly stateChanges: StateChanges;
	/** Full step trace (for debugger, may be large) */
	readonly stepTrace?: readonly TraceStep[];
	/** Access list generated */
	readonly accessList?: AccessList;
	/** Created contract address (if deployment) */
	readonly createdAddress?: Address;
	/** Transaction hash (if added to blockchain) */
	readonly txHash?: Hash;
};

/**
 * Access list entry.
 */
export type AccessListEntry = {
	readonly address: Address;
	readonly storageKeys: readonly Hex[];
};

export type AccessList = readonly AccessListEntry[];

/**
 * Simulation request (call without state modification).
 */
export type SimulationRequest = {
	/** Target address */
	readonly to?: Address;
	/** Call data */
	readonly data?: Hex;
	/** Value to send */
	readonly value?: bigint;
	/** Caller address */
	readonly from?: Address;
	/** Gas limit */
	readonly gas?: bigint;
	/** Block number to simulate at */
	readonly blockNumber?: BlockNumber;
	/** State overrides */
	readonly stateOverrides?: StateOverrides;
	/** Generate access list */
	readonly createAccessList?: boolean;
	/** Enable full step trace */
	readonly createTrace?: boolean;
};

/**
 * State overrides for simulation.
 */
export type StateOverrides = Readonly<Record<Address, AccountOverride>>;

/**
 * Account state override.
 */
export type AccountOverride = {
	readonly balance?: bigint;
	readonly nonce?: bigint;
	readonly code?: Hex;
	readonly state?: Readonly<Record<Hex, Hex>>;
	readonly stateDiff?: Readonly<Record<Hex, Hex>>;
};

/**
 * Transaction replay request.
 */
export type ReplayRequest = {
	/** Transaction hash to replay */
	readonly txHash: Hash;
	/** Enable full step trace */
	readonly createTrace?: boolean;
};

/**
 * Transaction info for replay context.
 */
export type TransactionInfo = {
	readonly hash: Hash;
	readonly blockNumber: BlockNumber;
	readonly blockHash: Hash;
	readonly transactionIndex: number;
	readonly from: Address;
	readonly to?: Address;
	readonly value: bigint;
	readonly input: Hex;
	readonly gas: bigint;
	readonly gasPrice?: bigint;
	readonly maxFeePerGas?: bigint;
	readonly maxPriorityFeePerGas?: bigint;
	readonly nonce: bigint;
	readonly timestamp: Timestamp;
	readonly status: ExecutionStatus;
	/** Method signature (4 bytes) */
	readonly methodId?: Hex;
	/** Decoded function name */
	readonly functionName?: string;
};
