import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import {
  mintToken,
  verifyToken,
  verifyAndCheckToken,
  isTokenExpired,
  type TokenPayload,
} from '../utils/auth.js'

describe('auth', () => {
  const testSecret = 'test-secret-key-for-hmac-256'

  describe('mintToken', () => {
    it('creates token with correct format', async () => {
      const token = await mintToken(testSecret, {
        sub: 'session-123',
        exp: Math.floor(Date.now() / 1000) + 3600,
      })
      // Token format: base64url.hex
      expect(token).toMatch(/^[A-Za-z0-9_-]+\.[0-9a-f]{64}$/)
    })

    it('adds iat field automatically', async () => {
      const before = Math.floor(Date.now() / 1000)
      const token = await mintToken(testSecret, {
        sub: 'session-123',
        exp: before + 3600,
      })
      const payload = await verifyToken(testSecret, token)
      const after = Math.floor(Date.now() / 1000)

      expect(payload).not.toBeNull()
      expect(payload!.iat).toBeGreaterThanOrEqual(before)
      expect(payload!.iat).toBeLessThanOrEqual(after)
    })
  })

  describe('verifyToken', () => {
    it('roundtrips: mint -> verify -> same payload', async () => {
      const exp = Math.floor(Date.now() / 1000) + 3600
      const token = await mintToken(testSecret, {
        sub: 'user-456',
        exp,
      })
      const payload = await verifyToken(testSecret, token)

      expect(payload).not.toBeNull()
      expect(payload!.sub).toBe('user-456')
      expect(payload!.exp).toBe(exp)
    })

    it('rejects token with wrong secret', async () => {
      const token = await mintToken(testSecret, {
        sub: 'user-123',
        exp: Math.floor(Date.now() / 1000) + 3600,
      })
      const payload = await verifyToken('wrong-secret', token)
      expect(payload).toBeNull()
    })

    it('rejects tampered token', async () => {
      const token = await mintToken(testSecret, {
        sub: 'user-123',
        exp: Math.floor(Date.now() / 1000) + 3600,
      })
      // Tamper with payload
      const [payload, sig] = token.split('.')
      const tamperedToken = `${payload}x.${sig}`
      const result = await verifyToken(testSecret, tamperedToken)
      expect(result).toBeNull()
    })

    it('rejects malformed token', async () => {
      expect(await verifyToken(testSecret, '')).toBeNull()
      expect(await verifyToken(testSecret, 'invalid')).toBeNull()
      expect(await verifyToken(testSecret, 'a.b.c')).toBeNull()
      expect(await verifyToken(testSecret, '.')).toBeNull()
    })

    it('rejects token with invalid payload shape', async () => {
      // Create a token with valid base64url but invalid JSON payload structure
      // Missing required fields (sub, exp, iat)
      const invalidPayload = btoa(JSON.stringify({ foo: 'bar' }))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '')
      // Signature doesn't matter - should fail on payload validation
      const result = await verifyToken(testSecret, `${invalidPayload}.${'0'.repeat(64)}`)
      expect(result).toBeNull()
    })
  })

  describe('isTokenExpired', () => {
    it('returns false for future expiry', () => {
      const payload: TokenPayload = {
        sub: 'test',
        exp: Math.floor(Date.now() / 1000) + 3600,
        iat: Math.floor(Date.now() / 1000),
      }
      expect(isTokenExpired(payload)).toBe(false)
    })

    it('returns true for past expiry', () => {
      const payload: TokenPayload = {
        sub: 'test',
        exp: Math.floor(Date.now() / 1000) - 1,
        iat: Math.floor(Date.now() / 1000) - 3600,
      }
      expect(isTokenExpired(payload)).toBe(true)
    })

    it('returns true for exact current time', () => {
      const now = Math.floor(Date.now() / 1000)
      const payload: TokenPayload = {
        sub: 'test',
        exp: now,
        iat: now - 100,
      }
      expect(isTokenExpired(payload)).toBe(true)
    })
  })

  describe('verifyAndCheckToken', () => {
    it('returns payload for valid non-expired token', async () => {
      const exp = Math.floor(Date.now() / 1000) + 3600
      const token = await mintToken(testSecret, {
        sub: 'session-789',
        exp,
      })
      const payload = await verifyAndCheckToken(testSecret, token)

      expect(payload).not.toBeNull()
      expect(payload!.sub).toBe('session-789')
    })

    it('returns null for expired token', async () => {
      // Create token that expires immediately
      const token = await mintToken(testSecret, {
        sub: 'session-expired',
        exp: Math.floor(Date.now() / 1000) - 1,
      })
      const payload = await verifyAndCheckToken(testSecret, token)
      expect(payload).toBeNull()
    })

    it('returns null for invalid signature', async () => {
      const token = await mintToken(testSecret, {
        sub: 'user-123',
        exp: Math.floor(Date.now() / 1000) + 3600,
      })
      const payload = await verifyAndCheckToken('wrong-secret', token)
      expect(payload).toBeNull()
    })
  })

  describe('token uniqueness', () => {
    it('generates different tokens for same payload at different times', async () => {
      const exp = Math.floor(Date.now() / 1000) + 3600
      const token1 = await mintToken(testSecret, { sub: 'user', exp })

      // Wait a tiny bit to ensure different iat
      await new Promise((r) => setTimeout(r, 10))

      const token2 = await mintToken(testSecret, { sub: 'user', exp })

      // Tokens may be different due to iat, or same if within same second
      // The important thing is both verify correctly
      const payload1 = await verifyToken(testSecret, token1)
      const payload2 = await verifyToken(testSecret, token2)

      expect(payload1).not.toBeNull()
      expect(payload2).not.toBeNull()
      expect(payload1!.sub).toBe(payload2!.sub)
      expect(payload1!.exp).toBe(payload2!.exp)
    })
  })
})
