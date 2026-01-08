import { describe, expect, it } from 'vitest'
import { createCacheKey, hashParams, parseCacheKey } from '../utils/cache-keys.js'

describe('cache-keys', () => {
  describe('hashParams', () => {
    it('produces deterministic hash for same params', () => {
      const params = ['0x1234', 42, true]
      const hash1 = hashParams(params)
      const hash2 = hashParams(params)
      expect(hash1).toBe(hash2)
    })

    it('produces different hash for different params', () => {
      const hash1 = hashParams(['0x1234'])
      const hash2 = hashParams(['0x5678'])
      expect(hash1).not.toBe(hash2)
    })

    it('handles empty array', () => {
      const hash = hashParams([])
      expect(hash).toMatch(/^[0-9a-f]{8}$/)
    })

    it('handles nested objects', () => {
      const params = [{ address: '0x1234', value: 100 }]
      const hash = hashParams(params)
      expect(hash).toMatch(/^[0-9a-f]{8}$/)
    })

    it('produces same hash regardless of object key order (stable stringify)', () => {
      // With stable stringify, key order should not matter
      const hash1 = hashParams([{ a: 1, b: 2 }])
      const hash2 = hashParams([{ b: 2, a: 1 }])
      expect(hash1).toBe(hash2)
    })

    it('handles bigint values', () => {
      const hash = hashParams([BigInt('12345678901234567890')])
      expect(hash).toMatch(/^[0-9a-f]{8}$/)
    })

    it('handles null and undefined', () => {
      const hash1 = hashParams([null])
      const hash2 = hashParams([undefined])
      expect(hash1).toMatch(/^[0-9a-f]{8}$/)
      expect(hash2).toMatch(/^[0-9a-f]{8}$/)
      expect(hash1).not.toBe(hash2)
    })
  })

  describe('createCacheKey', () => {
    it('creates deterministic key for same inputs', () => {
      const opts = {
        chainId: 8453,
        method: 'eth_getStorageAt',
        params: ['0x1234', '0x0', 'latest'],
        epoch: 100,
      }
      const key1 = createCacheKey(opts)
      const key2 = createCacheKey(opts)
      expect(key1).toBe(key2)
    })

    it('changes when epoch changes', () => {
      const base = {
        chainId: 8453,
        method: 'eth_getStorageAt',
        params: ['0x1234', '0x0', 'latest'],
      }
      const key1 = createCacheKey({ ...base, epoch: 100 })
      const key2 = createCacheKey({ ...base, epoch: 101 })
      expect(key1).not.toBe(key2)
    })

    it('changes when chainId changes', () => {
      const base = {
        method: 'eth_getStorageAt',
        params: ['0x1234'],
        epoch: 100,
      }
      const key1 = createCacheKey({ ...base, chainId: 8453 })
      const key2 = createCacheKey({ ...base, chainId: 1 })
      expect(key1).not.toBe(key2)
    })

    it('changes when method changes', () => {
      const base = {
        chainId: 8453,
        params: ['0x1234'],
        epoch: 100,
      }
      const key1 = createCacheKey({ ...base, method: 'eth_getStorageAt' })
      const key2 = createCacheKey({ ...base, method: 'eth_getCode' })
      expect(key1).not.toBe(key2)
    })

    it('changes when params change', () => {
      const base = {
        chainId: 8453,
        method: 'eth_getStorageAt',
        epoch: 100,
      }
      const key1 = createCacheKey({ ...base, params: ['0x1234'] })
      const key2 = createCacheKey({ ...base, params: ['0x5678'] })
      expect(key1).not.toBe(key2)
    })

    it('follows expected format with pipe delimiter', () => {
      const key = createCacheKey({
        chainId: 8453,
        method: 'eth_getCode',
        params: ['0xabc'],
        epoch: 42,
      })
      expect(key).toMatch(/^rpc\|8453\|eth_getCode\|[0-9a-f]{8}\|42$/)
    })

    it('throws if method contains delimiter', () => {
      expect(() =>
        createCacheKey({
          chainId: 8453,
          method: 'invalid|method',
          params: [],
          epoch: 1,
        })
      ).toThrow("Method name cannot contain '|'")
    })
  })

  describe('parseCacheKey', () => {
    it('parses valid cache key', () => {
      const key = 'rpc|8453|eth_getCode|abcd1234|42'
      const parsed = parseCacheKey(key)
      expect(parsed).toEqual({
        chainId: 8453,
        method: 'eth_getCode',
        params: [], // params cannot be recovered from hash
        epoch: 42,
      })
    })

    it('returns null for invalid format', () => {
      expect(parseCacheKey('invalid')).toBeNull()
      expect(parseCacheKey('rpc|8453|method')).toBeNull()
      expect(parseCacheKey('other|8453|method|hash|42')).toBeNull()
    })

    it('returns null for non-numeric chainId', () => {
      expect(parseCacheKey('rpc|abc|method|hash|42')).toBeNull()
    })

    it('returns null for non-numeric epoch', () => {
      expect(parseCacheKey('rpc|8453|method|hash|abc')).toBeNull()
    })

    it('handles method names with colons', () => {
      const key = 'rpc|8453|namespace:method|abcd1234|42'
      const parsed = parseCacheKey(key)
      expect(parsed).toEqual({
        chainId: 8453,
        method: 'namespace:method',
        params: [],
        epoch: 42,
      })
    })
  })
})
