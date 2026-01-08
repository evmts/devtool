import { describe, expect, it } from 'vitest'
import {
  addressEquals,
  checksumAddress,
  hasValidChecksum,
  isValidAddress,
  normalizeAddress,
  padAddress,
} from '../utils/address.js'
import { toAddress } from '../schemas/common.js'

describe('address utils', () => {
  const lower = '0x52908400098527886e0f7030069857d2e4169ee7'
  const checksum = '0x52908400098527886E0F7030069857D2E4169EE7'

  it('validates basic address format', () => {
    expect(isValidAddress(lower)).toBe(true)
    expect(isValidAddress('0x1234')).toBe(false)
  })

  it('produces EIP-55 checksum addresses', () => {
    expect(checksumAddress(lower)).toBe(checksum)
  })

  it('normalizes addresses with optional checksum', () => {
    expect(normalizeAddress(checksum)).toBe(lower)
    expect(normalizeAddress(checksum, true)).toBe(checksum)
    expect(normalizeAddress('0x1234')).toBeNull()
  })

  it('validates checksum rules', () => {
    const upper = `0x${checksum.slice(2).toUpperCase()}`
    expect(hasValidChecksum(lower)).toBe(true)
    expect(hasValidChecksum(checksum)).toBe(true)
    expect(hasValidChecksum(upper)).toBe(true)
    expect(hasValidChecksum('0x52908400098527886E0F7030069857D2E4169Ee8')).toBe(false)
  })

  it('compares addresses case-insensitively', () => {
    expect(addressEquals(lower, checksum)).toBe(true)
    expect(addressEquals(lower, '0x0000000000000000000000000000000000000000')).toBe(false)
    expect(addressEquals('0x1234', lower)).toBe(false)
  })

  it('pads addresses to 32-byte storage slots', () => {
    expect(padAddress(toAddress(lower as `0x${string}`))).toBe(
      '0x00000000000000000000000052908400098527886e0f7030069857d2e4169ee7'
    )
  })
})
