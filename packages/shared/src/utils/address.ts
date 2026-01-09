/**
 * Address utilities - validation and checksum.
 * Implements EIP-55 mixed-case checksum.
 */

import type { Address } from '../schemas/common.js';

const ADDRESS_REGEX = /^0x[0-9a-fA-F]{40}$/;

/**
 * Check if string is a valid Ethereum address format.
 * Does NOT validate checksum.
 */
export function isValidAddress(value: string): boolean {
	return ADDRESS_REGEX.test(value);
}

type BigInt5 = [bigint, bigint, bigint, bigint, bigint];
type BigInt5x5 = [BigInt5, BigInt5, BigInt5, BigInt5, BigInt5];
type Num5 = [number, number, number, number, number];
type Num5x5 = [Num5, Num5, Num5, Num5, Num5];

/**
 * Keccak-256 hash for address checksumming.
 * Minimal implementation - in production consider using a library.
 */
function keccak256(input: Uint8Array): Uint8Array {
	// Keccak-256 round constants (24 rounds)
	const RC: readonly bigint[] = [
		0x0000000000000001n,
		0x0000000000008082n,
		0x800000000000808an,
		0x8000000080008000n,
		0x000000000000808bn,
		0x0000000080000001n,
		0x8000000080008081n,
		0x8000000000008009n,
		0x000000000000008an,
		0x0000000000000088n,
		0x0000000080008009n,
		0x000000008000000an,
		0x000000008000808bn,
		0x800000000000008bn,
		0x8000000000008089n,
		0x8000000000008003n,
		0x8000000000008002n,
		0x8000000000000080n,
		0x000000000000800an,
		0x800000008000000an,
		0x8000000080008081n,
		0x8000000000008080n,
		0x0000000080000001n,
		0x8000000080008008n,
	];

	const ROTATIONS: Num5x5 = [
		[0, 36, 3, 41, 18],
		[1, 44, 10, 45, 2],
		[62, 6, 43, 15, 61],
		[28, 55, 25, 21, 56],
		[27, 20, 39, 8, 14],
	];

	const rate = 136;
	const outputLen = 32;

	// Pad input (keccak padding: 0x01...0x80)
	const padLen = (rate - ((input.length + 1) % rate)) % rate;
	const padded = new Uint8Array(input.length + padLen + 1);
	padded.set(input);
	padded[input.length] = 0x01;
	const lastIdx = padded.length - 1;
	padded[lastIdx] = (padded[lastIdx] ?? 0) | 0x80;

	// Initialize state (5x5 array of 64-bit values)
	const state: BigInt5x5 = [
		[0n, 0n, 0n, 0n, 0n],
		[0n, 0n, 0n, 0n, 0n],
		[0n, 0n, 0n, 0n, 0n],
		[0n, 0n, 0n, 0n, 0n],
		[0n, 0n, 0n, 0n, 0n],
	];

	const rotl64 = (x: bigint, n: number): bigint => {
		const mask = 0xffffffffffffffffn;
		const nb = BigInt(n);
		return ((x << nb) | (x >> (64n - nb))) & mask;
	};

	// Helper to safely get state values with defaults
	const getState = (x: number, y: number): bigint =>
		state[x as 0 | 1 | 2 | 3 | 4][y as 0 | 1 | 2 | 3 | 4];
	const setState = (x: number, y: number, val: bigint): void => {
		state[x as 0 | 1 | 2 | 3 | 4][y as 0 | 1 | 2 | 3 | 4] = val;
	};

	// Absorb
	for (let offset = 0; offset < padded.length; offset += rate) {
		// XOR block into state
		for (let i = 0; i < rate / 8; i++) {
			const x = i % 5;
			const y = Math.floor(i / 5);
			let val = 0n;
			for (let j = 0; j < 8; j++) {
				val |= BigInt(padded[offset + i * 8 + j] ?? 0) << BigInt(j * 8);
			}
			setState(x, y, getState(x, y) ^ val);
		}

		// Keccak-f[1600] permutation
		for (let round = 0; round < 24; round++) {
			// Theta
			const C: BigInt5 = [0n, 0n, 0n, 0n, 0n];
			for (let x = 0; x < 5; x++) {
				C[x as 0 | 1 | 2 | 3 | 4] =
					getState(x, 0) ^ getState(x, 1) ^ getState(x, 2) ^ getState(x, 3) ^ getState(x, 4);
			}
			const D: BigInt5 = [0n, 0n, 0n, 0n, 0n];
			for (let x = 0; x < 5; x++) {
				D[x as 0 | 1 | 2 | 3 | 4] =
					C[((x + 4) % 5) as 0 | 1 | 2 | 3 | 4] ^ rotl64(C[((x + 1) % 5) as 0 | 1 | 2 | 3 | 4], 1);
			}
			for (let x = 0; x < 5; x++) {
				for (let y = 0; y < 5; y++) {
					setState(x, y, getState(x, y) ^ D[x as 0 | 1 | 2 | 3 | 4]);
				}
			}

			// Rho and Pi
			const B: BigInt5x5 = [
				[0n, 0n, 0n, 0n, 0n],
				[0n, 0n, 0n, 0n, 0n],
				[0n, 0n, 0n, 0n, 0n],
				[0n, 0n, 0n, 0n, 0n],
				[0n, 0n, 0n, 0n, 0n],
			];
			for (let x = 0; x < 5; x++) {
				for (let y = 0; y < 5; y++) {
					const destIdx = ((2 * x + 3 * y) % 5) as 0 | 1 | 2 | 3 | 4;
					B[y as 0 | 1 | 2 | 3 | 4][destIdx] = rotl64(
						getState(x, y),
						ROTATIONS[x as 0 | 1 | 2 | 3 | 4][y as 0 | 1 | 2 | 3 | 4]
					);
				}
			}

			// Chi
			for (let x = 0; x < 5; x++) {
				for (let y = 0; y < 5; y++) {
					const xi = x as 0 | 1 | 2 | 3 | 4;
					const yi = y as 0 | 1 | 2 | 3 | 4;
					const x1 = ((x + 1) % 5) as 0 | 1 | 2 | 3 | 4;
					const x2 = ((x + 2) % 5) as 0 | 1 | 2 | 3 | 4;
					setState(x, y, B[xi][yi] ^ (~B[x1][yi] & B[x2][yi]));
				}
			}

			// Iota
			setState(0, 0, getState(0, 0) ^ (RC[round] ?? 0n));
		}
	}

	// Squeeze
	const output = new Uint8Array(outputLen);
	for (let i = 0; i < outputLen / 8; i++) {
		const x = i % 5;
		const y = Math.floor(i / 5);
		const val = getState(x, y);
		for (let j = 0; j < 8; j++) {
			output[i * 8 + j] = Number((val >> BigInt(j * 8)) & 0xffn);
		}
	}

	return output;
}

/**
 * Convert address to EIP-55 checksummed format.
 */
export function checksumAddress(address: Address | string): Address {
	if (!isValidAddress(address)) {
		throw new Error(`Invalid address: ${address}`);
	}

	const addr = address.toLowerCase().slice(2);
	const addrBytes = new TextEncoder().encode(addr);
	const hash = keccak256(addrBytes);
	const hashHex = Array.from(hash)
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('');

	let checksummed = '0x';
	for (let i = 0; i < 40; i++) {
		const char = addr[i] ?? '';
		const hashNibble = Number.parseInt(hashHex[i] ?? '0', 16);
		checksummed += hashNibble >= 8 ? char.toUpperCase() : char;
	}

	return checksummed as Address;
}

/**
 * Normalize address: lowercase, validate, optionally checksum.
 * Returns null if invalid.
 */
export function normalizeAddress(value: string, checksum = false): Address | null {
	if (!isValidAddress(value)) return null;
	const normalized = value.toLowerCase() as Address;
	return checksum ? checksumAddress(normalized) : normalized;
}

/**
 * Validate EIP-55 checksum.
 * Returns true if address has valid checksum or is all lowercase/uppercase.
 */
export function hasValidChecksum(address: string): boolean {
	if (!isValidAddress(address)) return false;

	// All lowercase or all uppercase is valid
	const addr = address.slice(2);
	if (addr === addr.toLowerCase() || addr === addr.toUpperCase()) {
		return true;
	}

	// Mixed case must match checksum
	try {
		return checksumAddress(address) === address;
	} catch {
		return false;
	}
}

/**
 * Compare two addresses for equality (case-insensitive).
 */
export function addressEquals(a: Address | string, b: Address | string): boolean {
	if (!isValidAddress(a) || !isValidAddress(b)) return false;
	return a.toLowerCase() === b.toLowerCase();
}

/**
 * Get the zero-padded address (for storage slot keys).
 * Pads to 32 bytes (64 hex chars).
 */
export function padAddress(address: Address): `0x${string}` {
	const cleanAddr = address.toLowerCase().slice(2);
	return `0x${cleanAddr.padStart(64, '0')}`;
}
