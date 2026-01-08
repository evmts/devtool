/**
 * Epoch-based caching for RPC responses.
 * Uses Cloudflare Cache API with cache keys from @devtool/shared.
 */

import { createCacheKey } from '@devtool/shared'

export type CacheStatus = 'HIT' | 'MISS' | 'BYPASS'

export type CacheConfig = {
  /** Cache namespace (e.g., 'rpc-8453') */
  namespace: string
  /** Default TTL in seconds */
  ttl: number
}

const DEFAULT_TTL = 300 // 5 minutes

/** Methods that should bypass cache (time-sensitive) */
const BYPASS_METHODS = new Set(['eth_blockNumber', 'eth_estimateGas'])

/** Check if method should bypass cache */
export function shouldBypassCache(method: string): boolean {
  return BYPASS_METHODS.has(method)
}

/** Build cache key for RPC request */
export function buildCacheKey(
  chainId: number,
  method: string,
  params: unknown[],
  epoch: number
): string {
  return createCacheKey({ chainId, method, params, epoch })
}

/** Build cache URL for Cloudflare Cache API */
export function buildCacheUrl(cacheKey: string, namespace: string): string {
  // Cache API requires a valid URL; encode key to handle special chars
  return `https://cache.internal/${namespace}/${encodeURIComponent(cacheKey)}`
}

export type CachedResponse = {
  result: unknown
  cachedAt: number
}

/** Get cached response */
export async function getCached(
  cacheKey: string,
  namespace: string
): Promise<{ data: CachedResponse; status: 'HIT' } | { status: 'MISS' }> {
  const cache = caches.default
  const url = buildCacheUrl(cacheKey, namespace)
  const cached = await cache.match(url)

  if (!cached) {
    return { status: 'MISS' }
  }

  const data = (await cached.json()) as CachedResponse
  return { data, status: 'HIT' }
}

/** Store response in cache */
export async function setCached(
  cacheKey: string,
  namespace: string,
  result: unknown,
  ttl: number = DEFAULT_TTL
): Promise<void> {
  const cache = caches.default
  const url = buildCacheUrl(cacheKey, namespace)

  const data: CachedResponse = {
    result,
    cachedAt: Date.now(),
  }

  const response = new Response(JSON.stringify(data), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': `public, max-age=${ttl}`,
    },
  })

  await cache.put(url, response)
}

export type CacheResult =
  | { status: 'HIT'; result: unknown }
  | { status: 'MISS' }
  | { status: 'BYPASS' }

/** Get or compute cached response for RPC method */
export async function getOrSetCached(
  chainId: number,
  method: string,
  params: unknown[],
  epoch: number,
  namespace: string,
  fetcher: () => Promise<unknown>,
  ttl: number = DEFAULT_TTL
): Promise<{ result: unknown; status: CacheStatus }> {
  // Check if method should bypass cache
  if (shouldBypassCache(method)) {
    const result = await fetcher()
    return { result, status: 'BYPASS' }
  }

  const cacheKey = buildCacheKey(chainId, method, params, epoch)

  // Try to get from cache
  const cached = await getCached(cacheKey, namespace)
  if (cached.status === 'HIT') {
    return { result: cached.data.result, status: 'HIT' }
  }

  // Fetch and cache
  const result = await fetcher()
  await setCached(cacheKey, namespace, result, ttl)
  return { result, status: 'MISS' }
}
