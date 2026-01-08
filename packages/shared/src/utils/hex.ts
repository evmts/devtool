/**
 * Hex encoding/decoding utilities.
 * Works with branded Hex type from schemas/common.
 */

import type { Hex } from '../schemas/common.js'

/**
 * Convert hex string to Uint8Array.
 * Strips 0x prefix if present.
 */
export function hexToBytes(hex: Hex): Uint8Array {
  const cleanHex = hex.startsWith('0x') ? hex.slice(2) : hex
  if (cleanHex.length % 2 !== 0) {
    throw new Error(`Invalid hex string length: ${cleanHex.length}`)
  }
  const bytes = new Uint8Array(cleanHex.length / 2)
  for (let i = 0; i < cleanHex.length; i += 2) {
    const byte = Number.parseInt(cleanHex.slice(i, i + 2), 16)
    if (Number.isNaN(byte)) {
      throw new Error(`Invalid hex character at position ${i}`)
    }
    bytes[i / 2] = byte
  }
  return bytes
}

/**
 * Convert Uint8Array to hex string with 0x prefix.
 */
export function bytesToHex(bytes: Uint8Array): Hex {
  let hex = '0x'
  for (const byte of bytes) {
    hex += byte.toString(16).padStart(2, '0')
  }
  return hex as Hex
}

/**
 * Pad hex string to specified byte length (left-pad with zeros).
 * Length is in bytes, not hex characters.
 */
export function padHex(hex: Hex, byteLength: number): Hex {
  const cleanHex = hex.startsWith('0x') ? hex.slice(2) : hex
  const targetLength = byteLength * 2
  if (cleanHex.length > targetLength) {
    throw new Error(`Hex ${hex} exceeds target length of ${byteLength} bytes`)
  }
  return `0x${cleanHex.padStart(targetLength, '0')}` as Hex
}

/**
 * Concatenate multiple hex strings into one.
 */
export function concatHex(...hexes: Hex[]): Hex {
  let result = '0x'
  for (const hex of hexes) {
    result += hex.startsWith('0x') ? hex.slice(2) : hex
  }
  return result as Hex
}

/**
 * Slice a portion of a hex string.
 * Start and end are in bytes.
 */
export function sliceHex(hex: Hex, start: number, end?: number): Hex {
  const cleanHex = hex.startsWith('0x') ? hex.slice(2) : hex
  const startChar = start * 2
  const endChar = end !== undefined ? end * 2 : undefined
  return `0x${cleanHex.slice(startChar, endChar)}` as Hex
}

/**
 * Get byte length of hex string.
 * Throws if hex has odd length.
 */
export function hexLength(hex: Hex): number {
  const cleanHex = hex.startsWith('0x') ? hex.slice(2) : hex
  if (cleanHex.length % 2 !== 0) {
    throw new Error(`Invalid hex string length: ${cleanHex.length}`)
  }
  return cleanHex.length / 2
}

/**
 * Check if hex string is zero (all zeros).
 */
export function isZeroHex(hex: Hex): boolean {
  const cleanHex = hex.startsWith('0x') ? hex.slice(2) : hex
  return /^0*$/.test(cleanHex)
}

/**
 * Compare two hex strings for equality (case-insensitive).
 */
export function hexEquals(a: Hex, b: Hex): boolean {
  const cleanA = (a.startsWith('0x') ? a.slice(2) : a).toLowerCase()
  const cleanB = (b.startsWith('0x') ? b.slice(2) : b).toLowerCase()
  return cleanA === cleanB
}

/**
 * Convert number to hex string.
 */
export function numberToHex(num: number | bigint): Hex {
  if (typeof num === 'bigint') {
    return `0x${num.toString(16)}` as Hex
  }
  if (!Number.isInteger(num) || num < 0) {
    throw new Error(`Invalid number for hex conversion: ${num}`)
  }
  return `0x${num.toString(16)}` as Hex
}

/**
 * Parse hex string to number (for values that fit in JS number).
 */
export function hexToNumber(hex: Hex): number {
  const cleanHex = hex.startsWith('0x') ? hex.slice(2) : hex
  const num = Number.parseInt(cleanHex, 16)
  if (Number.isNaN(num)) {
    throw new Error(`Invalid hex number: ${hex}`)
  }
  return num
}

/**
 * Parse hex string to bigint (for large values).
 * Handles both 0x-prefixed and non-prefixed hex.
 */
export function hexToBigInt(hex: Hex): bigint {
  const cleanHex = hex.startsWith('0x') ? hex.slice(2) : hex
  return BigInt(`0x${cleanHex}`)
}
