/**
 * Cache key generation for RPC caching.
 * Based on ARCHITECTURE.md section 6: chainId + method + paramsHash + epoch
 */

/**
 * Stable JSON stringify with sorted keys.
 * Handles nested objects deterministically.
 * Supports toJSON method for Date, etc.
 */
function stableStringify(value: unknown): string {
  if (value === null || value === undefined) {
    return String(value)
  }
  if (typeof value === 'bigint') {
    return `${value.toString()}n`
  }
  if (typeof value !== 'object') {
    return JSON.stringify(value)
  }
  // Handle objects with toJSON method (Date, etc.)
  const obj = value as Record<string, unknown>
  if (typeof obj['toJSON'] === 'function') {
    return stableStringify((obj['toJSON'] as () => unknown)())
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`
  }
  // Object with sorted keys
  const keys = Object.keys(obj).sort()
  const pairs = keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`)
  return `{${pairs.join(',')}}`
}

/**
 * Hash params array to deterministic string.
 * Uses stable stringify for canonical representation.
 */
export function hashParams(params: unknown[]): string {
  const canonical = stableStringify(params)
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

// Delimiter that won't appear in RPC method names
const DELIMITER = '|'

/**
 * Create deterministic cache key for RPC responses.
 * Format: rpc|{chainId}|{method}|{paramsHash}|{epoch}
 * Uses | delimiter to avoid issues with : in method names.
 */
export function createCacheKey(opts: CacheKeyOptions): string {
  const { chainId, method, params, epoch } = opts
  if (method.includes(DELIMITER)) {
    throw new Error(`Method name cannot contain '${DELIMITER}': ${method}`)
  }
  const paramsHash = hashParams(params)
  return `rpc${DELIMITER}${chainId}${DELIMITER}${method}${DELIMITER}${paramsHash}${DELIMITER}${epoch}`
}

/**
 * Parse a cache key back into its components.
 * Returns null if invalid format.
 */
export function parseCacheKey(key: string): CacheKeyOptions | null {
  const parts = key.split(DELIMITER)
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
