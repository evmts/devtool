/**
 * Common branded types for Ethereum primitives.
 * Branded types prevent mixing Address/Hash at compile time.
 */

/** Ethereum address (20 bytes) */
export type Address = `0x${string}` & { readonly __brand: 'Address' };

/** Transaction/block hash (32 bytes) */
export type Hash = `0x${string}` & { readonly __brand: 'Hash' };

/** Generic hex string */
export type Hex = `0x${string}`;

/** Chain ID (Base = 8453) */
export type ChainId = number & { readonly __brand: 'ChainId' };

/** Block number */
export type BlockNumber = number & { readonly __brand: 'BlockNumber' };

/** Unix timestamp (seconds) */
export type Timestamp = number & { readonly __brand: 'Timestamp' };

// Regex patterns
const HEX_PATTERN = /^0x[0-9a-fA-F]*$/;

// Type guards and constructors

export const isHex = (value: string): value is Hex =>
	typeof value === 'string' && HEX_PATTERN.test(value) && value.length % 2 === 0;

export const isAddress = (value: string): value is Address => isHex(value) && value.length === 42;

export const isHash = (value: string): value is Hash => isHex(value) && value.length === 66;

export const toAddress = (value: `0x${string}`): Address => {
	if (!isAddress(value)) throw new Error(`Invalid address: ${value}`);
	return value as Address;
};

export const toHash = (value: `0x${string}`): Hash => {
	if (!isHash(value)) throw new Error(`Invalid hash: ${value}`);
	return value as Hash;
};

/** Unchecked cast - use when value is known valid */
export const asChainId = (value: number): ChainId => value as ChainId;

/** Unchecked cast - use when value is known valid */
export const asBlockNumber = (value: number): BlockNumber => value as BlockNumber;

/** Unchecked cast - use when value is known valid */
export const asTimestamp = (value: number): Timestamp => value as Timestamp;

/** Safe constructor with validation */
export const toChainId = (value: number): ChainId => {
	if (!Number.isInteger(value) || value < 0) throw new Error(`Invalid chainId: ${value}`);
	return value as ChainId;
};

/** Safe constructor with validation */
export const toBlockNumber = (value: number): BlockNumber => {
	if (!Number.isInteger(value) || value < 0) throw new Error(`Invalid blockNumber: ${value}`);
	return value as BlockNumber;
};

/** Safe constructor with validation */
export const toTimestamp = (value: number): Timestamp => {
	if (!Number.isInteger(value) || value < 0) throw new Error(`Invalid timestamp: ${value}`);
	return value as Timestamp;
};

// Constants
export const BASE_CHAIN_ID = 8453 as ChainId;
export const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000' as Address;
export const ZERO_HASH =
	'0x0000000000000000000000000000000000000000000000000000000000000000' as Hash;
