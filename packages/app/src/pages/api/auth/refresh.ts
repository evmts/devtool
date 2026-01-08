/**
 * Token refresh API endpoint.
 * Mints a new short-lived token for RPC gateway access.
 * Requires a valid (or recently expired) token to refresh.
 */

import type { APIRoute } from 'astro'
import { mintToken, verifyToken, DEFAULT_TOKEN_TTL } from '@devtool/shared'

// Grace period for expired tokens (5 minutes)
const REFRESH_GRACE_PERIOD = 5 * 60

export const POST: APIRoute = async ({ request, locals }) => {
  // Get auth secret from Cloudflare environment
  const runtime = locals.runtime as { env?: { AUTH_SECRET?: string } } | undefined
  const authSecret = runtime?.env?.AUTH_SECRET || import.meta.env.AUTH_SECRET

  // Fail if no secret configured
  if (!authSecret) {
    console.error('AUTH_SECRET not configured')
    return new Response(JSON.stringify({ error: 'Server configuration error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // Extract existing token from Authorization header
  const authHeader = request.headers.get('Authorization')
  const existingToken = authHeader?.replace('Bearer ', '')

  if (!existingToken) {
    return new Response(JSON.stringify({ error: 'Token required for refresh' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // Verify existing token signature
  const verified = await verifyToken(authSecret, existingToken)
  if (!verified) {
    return new Response(JSON.stringify({ error: 'Invalid token' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // Allow recently expired tokens (within grace period)
  const now = Math.floor(Date.now() / 1000)
  if (verified.exp + REFRESH_GRACE_PERIOD < now) {
    return new Response(JSON.stringify({ error: 'Token expired beyond grace period' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // Preserve session ID from existing token
  const sessionId = verified.sub

  // Calculate new expiry
  const now = Math.floor(Date.now() / 1000)
  const exp = now + DEFAULT_TOKEN_TTL
  const expiresAt = exp * 1000 // Convert to ms for client

  try {
    const token = await mintToken(authSecret, { sub: sessionId, exp })

    return new Response(JSON.stringify({ token, expiresAt }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    console.error('Token mint failed:', error)
    return new Response(JSON.stringify({ error: 'Token generation failed' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
