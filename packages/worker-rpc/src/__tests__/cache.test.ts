import { describe, it, expect } from 'vitest'
import { buildCacheKey, buildCacheUrl, shouldBypassCache } from '../cache.js'

describe('cache', () => {
  describe('buildCacheKey', () => {
    it('creates deterministic key for same inputs', () => {
      const key1 = buildCacheKey(8453, 'eth_getBalance', ['0x123', 'latest'], 100)
      const key2 = buildCacheKey(8453, 'eth_getBalance', ['0x123', 'latest'], 100)
      expect(key1).toBe(key2)
    })

    it('creates different keys for different params', () => {
      const key1 = buildCacheKey(8453, 'eth_getBalance', ['0x123', 'latest'], 100)
      const key2 = buildCacheKey(8453, 'eth_getBalance', ['0x456', 'latest'], 100)
      expect(key1).not.toBe(key2)
    })

    it('creates different keys for different epochs', () => {
      const key1 = buildCacheKey(8453, 'eth_getBalance', ['0x123', 'latest'], 100)
      const key2 = buildCacheKey(8453, 'eth_getBalance', ['0x123', 'latest'], 101)
      expect(key1).not.toBe(key2)
    })

    it('creates different keys for different methods', () => {
      const key1 = buildCacheKey(8453, 'eth_getBalance', ['0x123', 'latest'], 100)
      const key2 = buildCacheKey(8453, 'eth_getCode', ['0x123', 'latest'], 100)
      expect(key1).not.toBe(key2)
    })

    it('creates different keys for different chains', () => {
      const key1 = buildCacheKey(8453, 'eth_getBalance', ['0x123', 'latest'], 100)
      const key2 = buildCacheKey(1, 'eth_getBalance', ['0x123', 'latest'], 100)
      expect(key1).not.toBe(key2)
    })
  })

  describe('buildCacheUrl', () => {
    it('creates valid URL with encoded key', () => {
      const url = buildCacheUrl('rpc|8453|eth_getBalance|abc123|100', 'rpc-8453')
      expect(url).toBe('https://cache.internal/rpc-8453/rpc%7C8453%7Ceth_getBalance%7Cabc123%7C100')
    })

    it('encodes special characters', () => {
      const url = buildCacheUrl('key/with/slashes', 'ns')
      expect(url).toBe('https://cache.internal/ns/key%2Fwith%2Fslashes')
    })
  })

  describe('shouldBypassCache', () => {
    it('bypasses eth_blockNumber', () => {
      expect(shouldBypassCache('eth_blockNumber')).toBe(true)
    })

    it('bypasses eth_estimateGas', () => {
      expect(shouldBypassCache('eth_estimateGas')).toBe(true)
    })

    it('does not bypass eth_getBalance', () => {
      expect(shouldBypassCache('eth_getBalance')).toBe(false)
    })

    it('does not bypass eth_getStorageAt', () => {
      expect(shouldBypassCache('eth_getStorageAt')).toBe(false)
    })

    it('does not bypass eth_call', () => {
      expect(shouldBypassCache('eth_call')).toBe(false)
    })
  })
})
