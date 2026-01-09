import { describe, expect, it } from 'vitest'
import {
  bytesToHex,
  concatHex,
  hexEquals,
  hexLength,
  hexToBigInt,
  hexToBytes,
  hexToNumber,
  isZeroHex,
  numberToHex,
  padHex,
  sliceHex,
} from '../utils/hex.js'

describe('hex utils', () => {
  it('roundtrips bytes and hex', () => {
    const bytes = new Uint8Array([0, 15, 255])
    const hex = bytesToHex(bytes)
    expect(hex).toBe('0x000fff')
    expect(hexToBytes(hex)).toEqual(bytes)
  })

  it('pads and slices hex strings', () => {
    expect(padHex('0x1' as `0x${string}`, 2)).toBe('0x0001')
    expect(sliceHex('0x00112233' as `0x${string}`, 1, 3)).toBe('0x1122')
  })

  it('concatenates hex strings', () => {
    expect(concatHex('0xaa' as `0x${string}`, '0xbb' as `0x${string}`)).toBe('0xaabb')
  })

  it('measures length and zero values', () => {
    expect(hexLength('0x00' as `0x${string}`)).toBe(1)
    expect(isZeroHex('0x0000' as `0x${string}`)).toBe(true)
    expect(isZeroHex('0x01' as `0x${string}`)).toBe(false)
  })

  it('compares hex strings case-insensitively', () => {
    expect(hexEquals('0xAa' as `0x${string}`, '0xaa' as `0x${string}`)).toBe(true)
  })

  it('converts numbers to hex and back', () => {
    expect(numberToHex(10)).toBe('0xa')
    expect(hexToNumber('0x0a' as `0x${string}`)).toBe(10)
    expect(hexToBigInt('0x0a' as `0x${string}`)).toBe(10n)
    expect(() => numberToHex(-1)).toThrow('Invalid number for hex conversion')
  })
})
