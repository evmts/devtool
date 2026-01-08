/**
 * Contract artifacts worker - /contracts/:chainId/:address
 *
 * Fetches verified ABI/source via Basescan API with R2-backed caching.
 * Auth required per ARCHITECTURE.md section 13.
 */

import {
  type Address,
  type ChainId,
  type ContractArtifact,
  isAddress,
  verifyAndCheckToken,
  BASE_CHAIN_ID,
} from '@devtool/shared'
import { fetchContractArtifact, type WhatsAbiConfig } from './whatsabi.js'
import {
  getFromCache,
  storeInCache,
  scheduleRevalidation,
  getCacheControlHeader,
  type CacheConfig,
} from './cache.js'

/** Environment bindings */
interface Env {
  /** R2 bucket for contract artifacts */
  CONTRACTS_BUCKET: R2Bucket
  /** RPC endpoint URL (Alchemy) */
  ALCHEMY_RPC_URL: string
  /** Basescan API key */
  BASESCAN_API_KEY?: string
  /** Auth token secret */
  AUTH_SECRET: string
  /** Allowed origin for CORS */
  ALLOWED_ORIGIN?: string
}

/** Supported chain IDs (Base only for MVP) */
const SUPPORTED_CHAINS = new Set([8453, 84532])

/**
 * Parse route params from URL path
 * Expected: /contracts/:chainId/:address
 */
function parseRoute(url: URL): { chainId: number; address: string } | null {
  const match = url.pathname.match(/^\/contracts\/(\d+)\/(0x[a-fA-F0-9]{40})$/)
  if (!match || !match[1] || !match[2]) return null
  return {
    chainId: Number(match[1]),
    address: match[2].toLowerCase(),
  }
}

/**
 * Validate and normalize address
 */
function validateAddress(address: string): Address | null {
  if (!isAddress(address)) return null
  return address.toLowerCase() as Address
}

/**
 * Get auth token from request
 */
function getAuthToken(request: Request): string | null {
  // Check Authorization header first
  const authHeader = request.headers.get('Authorization')
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7)
  }

  // Check cookie
  const cookie = request.headers.get('Cookie')
  if (cookie) {
    const match = cookie.match(/devtool_token=([^;]+)/)
    if (match?.[1]) return match[1]
  }

  return null
}

/**
 * Create CORS headers
 */
function corsHeaders(origin: string | null, allowedOrigin?: string): HeadersInit {
  const headers: HeadersInit = {
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
  }

  // Only allow configured origin
  if (origin && allowedOrigin && origin === allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = origin
    headers['Access-Control-Allow-Credentials'] = 'true'
  }

  return headers
}

/**
 * Create JSON response with common headers
 */
function jsonResponse(
  data: unknown,
  status: number,
  cacheControl: string,
  origin: string | null,
  allowedOrigin?: string
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': cacheControl,
      ...corsHeaders(origin, allowedOrigin),
    },
  })
}

/**
 * Create error response
 */
function errorResponse(
  message: string,
  status: number,
  origin: string | null,
  allowedOrigin?: string
): Response {
  return jsonResponse(
    { error: message },
    status,
    'no-store',
    origin,
    allowedOrigin
  )
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)
    const origin = request.headers.get('Origin')

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(origin, env.ALLOWED_ORIGIN),
      })
    }

    // Only allow GET
    if (request.method !== 'GET') {
      return errorResponse('Method not allowed', 405, origin, env.ALLOWED_ORIGIN)
    }

    // Parse route
    const route = parseRoute(url)
    if (!route) {
      return errorResponse('Invalid route. Use /contracts/:chainId/:address', 400, origin, env.ALLOWED_ORIGIN)
    }

    // Validate chain ID
    if (!SUPPORTED_CHAINS.has(route.chainId)) {
      return errorResponse(`Unsupported chain. Supported: ${Array.from(SUPPORTED_CHAINS).join(', ')}`, 400, origin, env.ALLOWED_ORIGIN)
    }

    // Validate address
    const address = validateAddress(route.address)
    if (!address) {
      return errorResponse('Invalid address format', 400, origin, env.ALLOWED_ORIGIN)
    }

    // Auth check
    const token = getAuthToken(request)
    if (!token) {
      return errorResponse('Authorization required', 401, origin, env.ALLOWED_ORIGIN)
    }

    let payload
    try {
      payload = await verifyAndCheckToken(env.AUTH_SECRET, token)
    } catch {
      return errorResponse('Token verification failed', 401, origin, env.ALLOWED_ORIGIN)
    }
    if (!payload) {
      return errorResponse('Invalid or expired token', 401, origin, env.ALLOWED_ORIGIN)
    }

    const chainId = route.chainId as ChainId

    // Cache config
    const cacheConfig: CacheConfig = {
      r2: env.CONTRACTS_BUCKET,
      ctx,
    }

    // Whatsabi config
    const whatsabiConfig: WhatsAbiConfig = {
      rpcUrl: env.ALCHEMY_RPC_URL,
      basescanApiKey: env.BASESCAN_API_KEY,
    }

    // Fetch function for revalidation
    const fetchFn = () => fetchContractArtifact(address, chainId, whatsabiConfig)

    // Try cache first
    const cached = await getFromCache(chainId, address, cacheConfig)

    if (cached) {
      // Schedule background revalidation if needed (uses ctx.waitUntil internally)
      if (cached.needsRevalidation) {
        scheduleRevalidation(chainId, address, fetchFn, cacheConfig)
      }

      return jsonResponse(
        cached.artifact,
        200,
        getCacheControlHeader(cached.artifact),
        origin,
        env.ALLOWED_ORIGIN
      )
    }

    // Cache miss - fetch fresh
    let artifact
    try {
      artifact = await fetchFn()
    } catch {
      return errorResponse('Failed to fetch contract artifact', 502, origin, env.ALLOWED_ORIGIN)
    }

    // Store in cache (fire and forget)
    ctx.waitUntil(storeInCache(artifact, cacheConfig))

    return jsonResponse(
      artifact,
      200,
      getCacheControlHeader(artifact),
      origin,
      env.ALLOWED_ORIGIN
    )
  },
}
