/**
 * Token refresh API endpoint.
 * Mints a new short-lived token for RPC gateway access.
 */

import type { APIRoute } from 'astro'
import { mintToken, DEFAULT_TOKEN_TTL } from '@devtool/shared'

export const POST: APIRoute = async ({ request, locals }) => {
  // Get auth secret from Cloudflare environment
  const runtime = locals.runtime as { env?: { AUTH_SECRET?: string } } | undefined
  const authSecret = runtime?.env?.AUTH_SECRET || import.meta.env.AUTH_SECRET || 'dev-secret-change-me'

  // Generate a session ID (in production, this would come from a session cookie)
  const sessionId = crypto.randomUUID()

  // Calculate expiry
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

// Also support GET for simple testing
export const GET: APIRoute = async (context) => {
  return POST(context)
}
