/**
 * Common branded types for Ethereum primitives.
 * Branded types prevent mixing Address/Hash at compile time.
 */

/** Ethereum address (20 bytes) */
export type Address = `0x${string}` & { readonly __brand: 'Address' }

/** Transaction/block hash (32 bytes) */
export type Hash = `0x${string}` & { readonly __brand: 'Hash' }

/** Generic hex string */
export type Hex = `0x${string}`

/** Chain ID (Base = 8453) */
export type ChainId = number & { readonly __brand: 'ChainId' }

/** Block number */
export type BlockNumber = number & { readonly __brand: 'BlockNumber' }

/** Unix timestamp (seconds) */
export type Timestamp = number & { readonly __brand: 'Timestamp' }

// Type guards and constructors

export const isHex = (value: string): value is Hex =>
  typeof value === 'string' && value.startsWith('0x')

export const isAddress = (value: string): value is Address =>
  isHex(value) && value.length === 42

export const isHash = (value: string): value is Hash =>
  isHex(value) && value.length === 66

export const toAddress = (value: `0x${string}`): Address => {
  if (!isAddress(value)) throw new Error(`Invalid address: ${value}`)
  return value as Address
}

export const toHash = (value: `0x${string}`): Hash => {
  if (!isHash(value)) throw new Error(`Invalid hash: ${value}`)
  return value as Hash
}

export const toChainId = (value: number): ChainId => value as ChainId

export const toBlockNumber = (value: number): BlockNumber => value as BlockNumber

export const toTimestamp = (value: number): Timestamp => value as Timestamp

// Constants
export const BASE_CHAIN_ID = 8453 as ChainId
export const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000' as Address
export const ZERO_HASH = '0x0000000000000000000000000000000000000000000000000000000000000000' as Hash
