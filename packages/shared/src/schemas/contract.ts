/**
 * Contract artifact types for verified ABI/source.
 * Based on ARCHITECTURE.md section 7.
 */

import type { Address, ChainId, Hex, Timestamp } from './common.js';

/**
 * JSON ABI item types following Solidity ABI spec.
 */
export type AbiItemType = 'function' | 'event' | 'error' | 'constructor' | 'fallback' | 'receive';

export type AbiStateMutability = 'pure' | 'view' | 'nonpayable' | 'payable';

export type AbiParameter = {
	readonly name: string;
	readonly type: string;
	readonly indexed?: boolean;
	readonly components?: readonly AbiParameter[];
	readonly internalType?: string;
};

export type AbiFunctionItem = {
	readonly type: 'function';
	readonly name: string;
	readonly inputs: readonly AbiParameter[];
	readonly outputs: readonly AbiParameter[];
	readonly stateMutability: AbiStateMutability;
};

export type AbiEventItem = {
	readonly type: 'event';
	readonly name: string;
	readonly inputs: readonly AbiParameter[];
	readonly anonymous?: boolean;
};

export type AbiErrorItem = {
	readonly type: 'error';
	readonly name: string;
	readonly inputs: readonly AbiParameter[];
};

export type AbiConstructorItem = {
	readonly type: 'constructor';
	readonly inputs: readonly AbiParameter[];
	readonly stateMutability: AbiStateMutability;
};

export type AbiFallbackItem = {
	readonly type: 'fallback';
	readonly stateMutability: AbiStateMutability;
};

export type AbiReceiveItem = {
	readonly type: 'receive';
	readonly stateMutability: 'payable';
};

export type AbiItem =
	| AbiFunctionItem
	| AbiEventItem
	| AbiErrorItem
	| AbiConstructorItem
	| AbiFallbackItem
	| AbiReceiveItem;

export type Abi = readonly AbiItem[];

/**
 * Solidity Standard JSON input (subset used for recompilation).
 */
export type SolcInput = {
	readonly language: 'Solidity';
	readonly sources: Readonly<Record<string, { readonly content: string }>>;
	readonly settings?: Readonly<Record<string, unknown>>;
};

/**
 * Contract artifact from /contracts/:chainId/:address
 *
 * Fetched via whatsabi, cached at SW -> edge -> R2 levels.
 * Used for: function decode, event decode, error decode, debugger source panel.
 */
export type ContractArtifact = {
	readonly address: Address;
	readonly chainId: ChainId;
	/** JSON ABI (undefined if unverified) */
	readonly abi?: Abi;
	/** Source files: filename -> source code */
	readonly sources?: Readonly<Record<string, string>>;
	/** Source maps: filename -> sourcemap JSON string */
	readonly sourcemaps?: Readonly<Record<string, string>>;
	/** Standard JSON input for deterministic solc recompiles */
	readonly solcInput?: SolcInput;
	/** Whether contract is verified on block explorer */
	readonly verified: boolean;
	/** Unix timestamp when artifact was fetched */
	readonly fetchedAt: Timestamp;
	/** Contract name if known */
	readonly name?: string;
	/** Compiler version if known */
	readonly compilerVersion?: string;
	/** Bytecode hash for verification */
	readonly bytecodeHash?: Hex;
};

/**
 * Request for contract artifact.
 */
export type ContractArtifactRequest = {
	readonly chainId: ChainId;
	readonly address: Address;
};

/**
 * Minimal contract info for lists/search.
 */
export type ContractInfo = {
	readonly address: Address;
	readonly name?: string;
	readonly verified: boolean;
};
