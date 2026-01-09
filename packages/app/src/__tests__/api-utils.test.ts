import { describe, expect, it, afterEach, beforeEach, vi } from 'vitest'
import { formatAge, formatEth, formatGasPercent, shortenAddress, shortenHash } from '../lib/api.js'

describe('app api formatting utilities', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2024-01-01T00:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('formats relative ages', () => {
    const now = Math.floor(Date.now() / 1000)
    expect(formatAge(now)).toBe('0s ago')
    expect(formatAge(now - 30)).toBe('30s ago')
    expect(formatAge(now - 120)).toBe('2m ago')
    expect(formatAge(now - 7200)).toBe('2h ago')
    expect(formatAge(now - 172800)).toBe('2d ago')
  })

  it('formats gas percent and ETH values', () => {
    expect(formatGasPercent(0n, 0n)).toBe('0%')
    expect(formatGasPercent(50n, 200n)).toBe('25%')
    expect(formatEth(0n)).toBe('0')
    expect(formatEth(1n)).toBe('<0.0001')
    expect(formatEth(1000000000000000000n)).toBe('1')
    expect(formatEth(1234500000000000000n)).toBe('1.2345')
  })

  it('shortens hashes and addresses', () => {
    const hash = '0x' + '11'.repeat(32)
    expect(shortenHash(hash)).toBe('0x111111...111111')
    expect(shortenAddress('0x1234567890abcdef1234567890abcdef12345678')).toBe('0x1234...5678')
  })
})
