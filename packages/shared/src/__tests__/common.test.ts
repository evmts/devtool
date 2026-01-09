import { describe, expect, it } from 'vitest'
import {
  BASE_CHAIN_ID,
  ZERO_ADDRESS,
  ZERO_HASH,
  isAddress,
  isHash,
  isHex,
  toAddress,
  toBlockNumber,
  toChainId,
  toHash,
  toTimestamp,
} from '../schemas/common.js'

describe('common schema helpers', () => {
  it('validates hex strings with even length', () => {
    expect(isHex('0x')).toBe(true)
    expect(isHex('0x0')).toBe(false)
    expect(isHex('0x00')).toBe(true)
    expect(isHex('0x0g')).toBe(false)
  })

  it('validates address and hash shapes', () => {
    expect(isAddress(ZERO_ADDRESS)).toBe(true)
    expect(isAddress('0x1234')).toBe(false)
    expect(isHash(ZERO_HASH)).toBe(true)
    expect(isHash('0x1234')).toBe(false)
  })

  it('constructs branded types and rejects invalid input', () => {
    expect(toAddress(ZERO_ADDRESS)).toBe(ZERO_ADDRESS)
    expect(() => toAddress('0x1234')).toThrow('Invalid address')
    expect(toHash(ZERO_HASH)).toBe(ZERO_HASH)
    expect(() => toHash('0x1234')).toThrow('Invalid hash')
  })

  it('validates numeric branded types', () => {
    expect(toChainId(BASE_CHAIN_ID)).toBe(BASE_CHAIN_ID)
    expect(() => toChainId(-1)).toThrow('Invalid chainId')
    expect(toBlockNumber(0)).toBe(0)
    expect(() => toBlockNumber(-1)).toThrow('Invalid blockNumber')
    expect(toTimestamp(1)).toBe(1)
    expect(() => toTimestamp(-1)).toThrow('Invalid timestamp')
  })
})
