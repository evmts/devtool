/**
 * Rate limiting per IP and per token.
 * Uses Cloudflare's CF-Connecting-IP header for IP detection.
 * Simple in-memory fixed window (per-isolate, resets on cold start).
 */

import { JSON_RPC_ERROR_CODES } from '@devtool/shared'

export type RateLimitConfig = {
  /** Max requests per window */
  maxRequests: number
  /** Window size in seconds */
  windowSec: number
}

/** Default rate limits */
export const DEFAULT_LIMITS = {
  perIp: { maxRequests: 100, windowSec: 60 } as RateLimitConfig,
  perToken: { maxRequests: 1000, windowSec: 60 } as RateLimitConfig,
}

export type RateLimitResult =
  | { allowed: true; remaining: number }
  | { allowed: false; retryAfter: number }

/** In-memory rate limit store (per-isolate, resets on cold start) */
const store = new Map<string, { count: number; resetAt: number }>()

/** Clean expired entries periodically */
function cleanExpired(): void {
  const now = Date.now()
  for (const [key, entry] of store) {
    if (entry.resetAt <= now) {
      store.delete(key)
    }
  }
}

/** Check and increment rate limit counter */
export function checkRateLimit(
  key: string,
  config: RateLimitConfig = DEFAULT_LIMITS.perIp
): RateLimitResult {
  const now = Date.now()
  const windowMs = config.windowSec * 1000

  // Periodic cleanup (every 100 checks)
  if (Math.random() < 0.01) cleanExpired()

  const entry = store.get(key)

  if (!entry || entry.resetAt <= now) {
    // Start new window
    store.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, remaining: config.maxRequests - 1 }
  }

  if (entry.count >= config.maxRequests) {
    // Rate limited
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000)
    return { allowed: false, retryAfter }
  }

  // Increment count
  entry.count++
  return { allowed: true, remaining: config.maxRequests - entry.count }
}

/** Build rate limit key for IP */
export function ipKey(ip: string): string {
  return `ip:${ip}`
}

/** Build rate limit key for token */
export function tokenKey(tokenSub: string): string {
  return `token:${tokenSub}`
}

/** Extract client IP from request */
export function getClientIp(request: Request): string {
  // Only trust CF-Connecting-IP (set by Cloudflare, cannot be spoofed)
  // Fall back to 0.0.0.0 if not present (local dev)
  return request.headers.get('CF-Connecting-IP') ?? '0.0.0.0'
}

export type RateLimitCheck = {
  allowed: boolean
  remaining: number
  retryAfter?: number
}

/** Check both IP and token rate limits */
export function checkLimits(
  ip: string,
  tokenSub?: string,
  limits: typeof DEFAULT_LIMITS = DEFAULT_LIMITS
): RateLimitCheck {
  // Check IP limit
  const ipResult = checkRateLimit(ipKey(ip), limits.perIp)
  if (!ipResult.allowed) {
    return { allowed: false, remaining: 0, retryAfter: ipResult.retryAfter }
  }

  // Check token limit if token provided
  if (tokenSub) {
    const tokenResult = checkRateLimit(tokenKey(tokenSub), limits.perToken)
    if (!tokenResult.allowed) {
      return { allowed: false, remaining: 0, retryAfter: tokenResult.retryAfter }
    }
    return { allowed: true, remaining: Math.min(ipResult.remaining, tokenResult.remaining) }
  }

  return { allowed: true, remaining: ipResult.remaining }
}

/** Create JSON-RPC error response for rate limit */
export function rateLimitError(retryAfter: number): { code: number; message: string } {
  return {
    code: JSON_RPC_ERROR_CODES.RATE_LIMITED,
    message: `Rate limit exceeded. Retry after ${retryAfter} seconds.`,
  }
}
