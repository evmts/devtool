/**
 * JSON-RPC Gateway Worker for /rpc/:chainId endpoint.
 * Scoped, cached, rate-limited proxy to Alchemy.
 *
 * Features:
 * - Method allowlist (blocks eth_sendRawTransaction, etc.)
 * - Epoch-based caching via X-Tevm-Epoch header
 * - Rate limiting per IP + per token
 * - Token validation via HMAC signature
 */

import {
  type JsonRpcRequest,
  type JsonRpcResponse,
  type JsonRpcErrorResponse,
  JSON_RPC_ERROR_CODES,
  verifyAndCheckToken,
  BASE_CHAIN_ID,
} from '@devtool/shared'
import { validateMethod } from './allowlist.js'
import { getOrSetCached, shouldBypassCache, type CacheStatus } from './cache.js'
import { checkLimits, getClientIp, rateLimitError } from './rate-limit.js'
import { proxyRequest, type ProxyConfig } from './proxy.js'

export interface Env {
  ALCHEMY_API_KEY: string
  AUTH_SECRET: string
}

// Cache config
const CACHE_NAMESPACE = 'rpc-8453'
const CACHE_TTL = 300 // 5 minutes

// CORS headers for cross-origin requests
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*', // TODO: restrict in prod
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Tevm-Epoch',
  'Access-Control-Max-Age': '86400',
}

/** Create JSON-RPC error response */
function jsonRpcError(
  id: string | number | null,
  code: number,
  message: string
): JsonRpcErrorResponse {
  return { jsonrpc: '2.0', id, error: { code, message } }
}

/** Create HTTP response with JSON-RPC body */
function rpcResponse(
  body: JsonRpcResponse,
  status: number,
  headers: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json',
      ...headers,
    },
  })
}

/** Parse chainId from URL path /rpc/:chainId */
function parseChainId(pathname: string): number | null {
  const match = pathname.match(/^\/rpc\/(\d+)$/)
  if (!match?.[1]) return null
  return Number.parseInt(match[1], 10)
}

/** Extract auth token from Authorization header */
function extractToken(request: Request): string | null {
  const auth = request.headers.get('Authorization')
  if (!auth?.startsWith('Bearer ')) return null
  return auth.slice(7)
}

/** Extract epoch from X-Tevm-Epoch header */
function extractEpoch(request: Request): number {
  const epoch = request.headers.get('X-Tevm-Epoch')
  if (!epoch) return 0
  const parsed = Number.parseInt(epoch, 10)
  return Number.isNaN(parsed) ? 0 : parsed
}

type ParseResult =
  | { ok: true; request: JsonRpcRequest }
  | { ok: false; error: 'parse' | 'batch' | 'invalid' }

/** Parse JSON-RPC request body */
async function parseBody(request: Request): Promise<ParseResult> {
  try {
    const body = (await request.json()) as unknown
    // Reject batch requests (MVP: single requests only)
    if (Array.isArray(body)) {
      return { ok: false, error: 'batch' }
    }
    // Basic validation
    if (typeof body !== 'object' || body === null) {
      return { ok: false, error: 'invalid' }
    }
    const obj = body as Record<string, unknown>
    if (obj['jsonrpc'] !== '2.0' || typeof obj['method'] !== 'string') {
      return { ok: false, error: 'invalid' }
    }
    return { ok: true, request: body as JsonRpcRequest }
  } catch {
    return { ok: false, error: 'parse' }
  }
}

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS })
    }

    // Only POST allowed
    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', {
        status: 405,
        headers: { ...CORS_HEADERS, Allow: 'POST, OPTIONS' },
      })
    }

    // Parse chain ID from path
    const chainId = parseChainId(url.pathname)
    if (chainId === null) {
      return new Response('Not Found', { status: 404, headers: CORS_HEADERS })
    }

    // MVP: only Base mainnet
    if (chainId !== BASE_CHAIN_ID) {
      return rpcResponse(
        jsonRpcError(null, JSON_RPC_ERROR_CODES.INVALID_REQUEST, `Chain ${chainId} not supported`),
        400
      )
    }

    // Validate auth token
    const token = extractToken(request)
    if (!token) {
      return rpcResponse(
        jsonRpcError(null, JSON_RPC_ERROR_CODES.UNAUTHORIZED, 'Missing authorization token'),
        401
      )
    }

    const tokenPayload = await verifyAndCheckToken(env.AUTH_SECRET, token)
    if (!tokenPayload) {
      return rpcResponse(
        jsonRpcError(null, JSON_RPC_ERROR_CODES.UNAUTHORIZED, 'Invalid or expired token'),
        401
      )
    }

    // Rate limiting
    const clientIp = getClientIp(request)
    const limitCheck = checkLimits(clientIp, tokenPayload.sub)
    if (!limitCheck.allowed) {
      const retryAfter = limitCheck.retryAfter ?? 60
      return rpcResponse(
        jsonRpcError(null, rateLimitError(retryAfter).code, rateLimitError(retryAfter).message),
        429,
        { 'Retry-After': String(retryAfter) }
      )
    }

    // Parse request body
    const parseResult = await parseBody(request)
    if (!parseResult.ok) {
      // JSON-RPC spec: -32700 for invalid JSON, -32600 for invalid request structure
      const isParseError = parseResult.error === 'parse'
      const code = isParseError
        ? JSON_RPC_ERROR_CODES.PARSE_ERROR
        : JSON_RPC_ERROR_CODES.INVALID_REQUEST
      const errorMsg = parseResult.error === 'batch'
        ? 'Batch requests not supported'
        : parseResult.error === 'parse'
        ? 'Invalid JSON'
        : 'Invalid JSON-RPC request'
      return rpcResponse(
        jsonRpcError(null, code, errorMsg),
        400
      )
    }

    const rpcRequest = parseResult.request

    // Validate method
    const methodCheck = validateMethod(rpcRequest.method)
    if (!methodCheck.allowed) {
      return rpcResponse(
        jsonRpcError(rpcRequest.id, methodCheck.code, methodCheck.message),
        403
      )
    }

    // Extract epoch for caching
    const epoch = extractEpoch(request)
    const params = Array.isArray(rpcRequest.params) ? rpcRequest.params : []

    // Build proxy config
    const proxyConfig: ProxyConfig = { apiKey: env.ALCHEMY_API_KEY }

    // Process request with caching
    let cacheStatus: CacheStatus = 'BYPASS'
    let result: JsonRpcResponse

    try {
      if (shouldBypassCache(rpcRequest.method)) {
        // No caching for time-sensitive methods
        const proxyResult = await proxyRequest(proxyConfig, rpcRequest)
        if (!proxyResult.ok) {
          return rpcResponse(
            jsonRpcError(rpcRequest.id, JSON_RPC_ERROR_CODES.SERVER_ERROR, proxyResult.error),
            502
          )
        }
        result = proxyResult.result
        cacheStatus = 'BYPASS'
      } else {
        // Use caching
        const cached = await getOrSetCached(
          chainId,
          rpcRequest.method,
          params,
          epoch,
          CACHE_NAMESPACE,
          async () => {
            const proxyResult = await proxyRequest(proxyConfig, rpcRequest)
            if (!proxyResult.ok) {
              throw new Error(proxyResult.error)
            }
            // Cache the entire response
            return proxyResult.result
          },
          CACHE_TTL
        )

        result = cached.result as JsonRpcResponse
        cacheStatus = cached.status
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upstream request failed'
      return rpcResponse(
        jsonRpcError(rpcRequest.id, JSON_RPC_ERROR_CODES.SERVER_ERROR, message),
        502
      )
    }

    // Return response with headers
    return rpcResponse(result, 200, {
      'X-Cache': cacheStatus,
      'X-Rate-Limit-Remaining': String(limitCheck.remaining),
    })
  },
}
