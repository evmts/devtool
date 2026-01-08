/**
 * Cache key generation for RPC caching.
 * Based on ARCHITECTURE.md section 6: chainId + method + paramsHash + epoch
 */

/**
 * Hash params array to deterministic string.
 * Uses JSON stringify for canonical representation.
 */
export function hashParams(params: unknown[]): string {
  const canonical = JSON.stringify(params)
  // Simple FNV-1a hash for speed (no crypto needed for cache keys)
  let hash = 2166136261
  for (let i = 0; i < canonical.length; i++) {
    hash ^= canonical.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  // Convert to hex, handle negative by unsigned right shift
  return (hash >>> 0).toString(16).padStart(8, '0')
}

export interface CacheKeyOptions {
  chainId: number
  method: string
  params: unknown[]
  epoch: number
}

/**
 * Create deterministic cache key for RPC responses.
 * Format: rpc:{chainId}:{method}:{paramsHash}:{epoch}
 */
export function createCacheKey(opts: CacheKeyOptions): string {
  const { chainId, method, params, epoch } = opts
  const paramsHash = hashParams(params)
  return `rpc:${chainId}:${method}:${paramsHash}:${epoch}`
}

/**
 * Parse a cache key back into its components.
 * Returns null if invalid format.
 */
export function parseCacheKey(key: string): CacheKeyOptions | null {
  const parts = key.split(':')
  if (parts.length !== 5 || parts[0] !== 'rpc') return null

  const chainIdStr = parts[1]
  const method = parts[2]
  const epochStr = parts[4]

  if (!chainIdStr || !method || !epochStr) return null

  const chainId = Number.parseInt(chainIdStr, 10)
  const epoch = Number.parseInt(epochStr, 10)

  if (Number.isNaN(chainId) || Number.isNaN(epoch)) return null

  // params cannot be recovered from hash, return empty array
  return { chainId, method, params: [], epoch }
}
