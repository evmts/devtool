import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import { JSON_RPC_ERROR_CODES } from '@devtool/shared'

describe('rate-limit', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2020-01-01T00:00:00Z'))
    vi.spyOn(Math, 'random').mockReturnValue(1)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('enforces fixed windows and resets', async () => {
    const { checkRateLimit } = await import('../rate-limit.js')
    const config = { maxRequests: 2, windowSec: 10 }

    expect(checkRateLimit('key', config)).toEqual({ allowed: true, remaining: 1 })
    expect(checkRateLimit('key', config)).toEqual({ allowed: true, remaining: 0 })
    const blocked = checkRateLimit('key', config)
    expect(blocked.allowed).toBe(false)

    vi.advanceTimersByTime(10_000)
    expect(checkRateLimit('key', config)).toEqual({ allowed: true, remaining: 1 })
  })

  it('combines IP and token limits', async () => {
    const { checkLimits, DEFAULT_LIMITS } = await import('../rate-limit.js')
    const limits = {
      perIp: { maxRequests: 1, windowSec: 60 },
      perToken: { maxRequests: 1, windowSec: 60 },
    }

    expect(checkLimits('1.2.3.4', 'user', limits)).toEqual({ allowed: true, remaining: 0 })
    expect(checkLimits('1.2.3.4', 'user', limits)).toEqual({ allowed: false, remaining: 0, retryAfter: 60 })
    expect(checkLimits('1.2.3.4', undefined, DEFAULT_LIMITS).allowed).toBe(true)
  })

  it('formats rate limit errors', async () => {
    const { rateLimitError } = await import('../rate-limit.js')
    expect(rateLimitError(5)).toEqual({
      code: JSON_RPC_ERROR_CODES.RATE_LIMITED,
      message: 'Rate limit exceeded. Retry after 5 seconds.',
    })
  })
})
