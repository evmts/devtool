import { describe, it, expect } from 'vitest'
import { isAllowedMethod, isDeniedMethod, validateMethod, RPC_ALLOWLIST, RPC_DENYLIST } from '../allowlist.js'
import { JSON_RPC_ERROR_CODES } from '@devtool/shared'

describe('allowlist', () => {
  describe('isAllowedMethod', () => {
    it('allows eth_getStorageAt', () => {
      expect(isAllowedMethod('eth_getStorageAt')).toBe(true)
    })

    it('allows eth_getCode', () => {
      expect(isAllowedMethod('eth_getCode')).toBe(true)
    })

    it('allows eth_getBalance', () => {
      expect(isAllowedMethod('eth_getBalance')).toBe(true)
    })

    it('allows eth_call', () => {
      expect(isAllowedMethod('eth_call')).toBe(true)
    })

    it('allows eth_blockNumber', () => {
      expect(isAllowedMethod('eth_blockNumber')).toBe(true)
    })

    it('rejects unknown methods', () => {
      expect(isAllowedMethod('eth_newFilter')).toBe(false)
    })

    it('rejects debug methods', () => {
      expect(isAllowedMethod('debug_traceTransaction')).toBe(false)
    })
  })

  describe('isDeniedMethod', () => {
    it('denies eth_sendRawTransaction', () => {
      expect(isDeniedMethod('eth_sendRawTransaction')).toBe(true)
    })

    it('denies eth_sendTransaction', () => {
      expect(isDeniedMethod('eth_sendTransaction')).toBe(true)
    })

    it('denies eth_sign', () => {
      expect(isDeniedMethod('eth_sign')).toBe(true)
    })

    it('denies personal_sign', () => {
      expect(isDeniedMethod('personal_sign')).toBe(true)
    })

    it('denies wallet_ prefix methods', () => {
      expect(isDeniedMethod('wallet_connect')).toBe(true)
      expect(isDeniedMethod('wallet_addEthereumChain')).toBe(true)
      expect(isDeniedMethod('wallet_switchEthereumChain')).toBe(true)
    })

    it('does not deny allowed methods', () => {
      expect(isDeniedMethod('eth_getBalance')).toBe(false)
    })
  })

  describe('validateMethod', () => {
    it('returns allowed for valid methods', () => {
      const result = validateMethod('eth_getStorageAt')
      expect(result).toEqual({ allowed: true })
    })

    it('returns METHOD_NOT_ALLOWED for denied methods', () => {
      const result = validateMethod('eth_sendRawTransaction')
      expect(result).toEqual({
        allowed: false,
        code: JSON_RPC_ERROR_CODES.METHOD_NOT_ALLOWED,
        message: 'Method eth_sendRawTransaction is not allowed',
      })
    })

    it('returns METHOD_NOT_FOUND for unknown methods', () => {
      const result = validateMethod('eth_newFilter')
      expect(result).toEqual({
        allowed: false,
        code: JSON_RPC_ERROR_CODES.METHOD_NOT_FOUND,
        message: 'Method eth_newFilter is not supported',
      })
    })

    it('returns METHOD_NOT_ALLOWED for wallet_ prefix', () => {
      const result = validateMethod('wallet_watchAsset')
      expect(result).toEqual({
        allowed: false,
        code: JSON_RPC_ERROR_CODES.METHOD_NOT_ALLOWED,
        message: 'Method wallet_watchAsset is not allowed',
      })
    })
  })

  describe('RPC_ALLOWLIST', () => {
    it('contains expected methods', () => {
      expect(RPC_ALLOWLIST).toContain('eth_getStorageAt')
      expect(RPC_ALLOWLIST).toContain('eth_getCode')
      expect(RPC_ALLOWLIST).toContain('eth_getBalance')
      expect(RPC_ALLOWLIST).toContain('eth_getTransactionCount')
      expect(RPC_ALLOWLIST).toContain('eth_getTransactionByHash')
      expect(RPC_ALLOWLIST).toContain('eth_getTransactionReceipt')
      expect(RPC_ALLOWLIST).toContain('eth_blockNumber')
      expect(RPC_ALLOWLIST).toContain('eth_getBlockByNumber')
      expect(RPC_ALLOWLIST).toContain('eth_getBlockByHash')
      expect(RPC_ALLOWLIST).toContain('eth_call')
      expect(RPC_ALLOWLIST).toContain('eth_estimateGas')
      expect(RPC_ALLOWLIST).toContain('eth_chainId')
    })
  })

  describe('RPC_DENYLIST', () => {
    it('contains send/sign methods', () => {
      expect(RPC_DENYLIST).toContain('eth_sendRawTransaction')
      expect(RPC_DENYLIST).toContain('eth_sendTransaction')
      expect(RPC_DENYLIST).toContain('eth_sign')
      expect(RPC_DENYLIST).toContain('personal_sign')
    })
  })
})
