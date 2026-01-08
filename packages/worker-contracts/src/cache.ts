/**
 * R2-backed cache with stale-while-revalidate for contract artifacts.
 *
 * Cache strategy:
 * - Verified contracts: long TTL (7 days), SWR revalidate in background
 * - Unverified contracts: short TTL (1 hour), always check if newly verified
 * - Edge cache (Cloudflare Cache API) fronts R2 for faster access
 */

import type { ContractArtifact, Address, ChainId } from '@devtool/shared'

/** Cache configuration */
export type CacheConfig = {
  /** R2 bucket binding */
  r2: R2Bucket
  /** Cloudflare execution context for waitUntil */
  ctx: ExecutionContext
}

/** TTL constants (seconds) */
const TTL = {
  /** Verified contract: 7 days */
  VERIFIED: 7 * 24 * 60 * 60,
  /** Unverified contract: 1 hour (check for verification) */
  UNVERIFIED: 60 * 60,
  /** Edge cache max age: 1 hour */
  EDGE_MAX_AGE: 60 * 60,
  /** SWR window for verified: 1 day */
  STALE_WHILE_REVALIDATE: 24 * 60 * 60,
}

/** Metadata stored with R2 object (all string values per R2 API) */
type CacheMetadataRaw = {
  verified: string // 'true' or 'false'
  cachedAt: string // stringified number
  ttl: string // stringified number
}

/** Parsed cache metadata */
type CacheMetadata = {
  verified: boolean
  cachedAt: number
  ttl: number
}

/**
 * Parse R2 string metadata to typed values
 */
function parseMetadata(raw: Record<string, string> | undefined): CacheMetadata | null {
  if (!raw) return null
  const cachedAtStr = raw['cachedAt']
  const ttlStr = raw['ttl']
  const verifiedStr = raw['verified']
  if (!cachedAtStr || !ttlStr) return null
  const cachedAt = Number(cachedAtStr)
  const ttl = Number(ttlStr)
  // Validate numeric values to avoid NaN in age/expiry math
  if (!Number.isFinite(cachedAt) || !Number.isFinite(ttl)) return null
  return {
    verified: verifiedStr === 'true',
    cachedAt,
    ttl,
  }
}

/**
 * Generate cache key for contract artifact
 */
export function getCacheKey(chainId: ChainId, address: Address): string {
  return `contracts/${chainId}/${address.toLowerCase()}`
}

/**
 * Check if cached artifact is stale
 */
function isStale(metadata: CacheMetadata): boolean {
  const now = Math.floor(Date.now() / 1000)
  return now > metadata.cachedAt + metadata.ttl
}

/**
 * Check if cached artifact is within SWR window (can serve stale while revalidating)
 */
function isWithinSwrWindow(metadata: CacheMetadata): boolean {
  const now = Math.floor(Date.now() / 1000)
  const staleAt = metadata.cachedAt + metadata.ttl
  const swrExpires = staleAt + TTL.STALE_WHILE_REVALIDATE
  return now <= swrExpires
}

/**
 * Get artifact from R2 cache
 */
export async function getFromCache(
  chainId: ChainId,
  address: Address,
  config: CacheConfig
): Promise<{ artifact: ContractArtifact; needsRevalidation: boolean } | null> {
  const key = getCacheKey(chainId, address)

  try {
    const object = await config.r2.get(key)
    if (!object) return null

    const metadata = parseMetadata(object.customMetadata)
    if (!metadata) return null

    const artifact = (await object.json()) as ContractArtifact

    // Check staleness
    if (isStale(metadata)) {
      // Only verified contracts get SWR behavior
      if (metadata.verified && isWithinSwrWindow(metadata)) {
        return { artifact, needsRevalidation: true }
      }
      // Unverified or beyond SWR window: cache miss
      return null
    }

    // Fresh cache hit
    return { artifact, needsRevalidation: false }
  } catch {
    return null
  }
}

/**
 * Store artifact in R2 cache
 */
export async function storeInCache(
  artifact: ContractArtifact,
  config: CacheConfig
): Promise<void> {
  const key = getCacheKey(artifact.chainId, artifact.address)
  const ttl = artifact.verified ? TTL.VERIFIED : TTL.UNVERIFIED
  const now = Math.floor(Date.now() / 1000)

  // R2 customMetadata requires string values
  const metadata: CacheMetadataRaw = {
    verified: String(artifact.verified),
    cachedAt: String(now),
    ttl: String(ttl),
  }

  // Different cache headers for verified vs unverified
  const cacheControl = artifact.verified
    ? `public, max-age=${TTL.EDGE_MAX_AGE}, stale-while-revalidate=${TTL.STALE_WHILE_REVALIDATE}`
    : `public, max-age=${TTL.UNVERIFIED}, must-revalidate`

  try {
    await config.r2.put(key, JSON.stringify(artifact), {
      customMetadata: metadata,
      httpMetadata: {
        contentType: 'application/json',
        cacheControl,
      },
    })
  } catch {
    // Swallow cache write errors - graceful degradation
  }
}

/**
 * Schedule background revalidation using waitUntil
 */
export function scheduleRevalidation(
  chainId: ChainId,
  address: Address,
  fetchFn: () => Promise<ContractArtifact>,
  config: CacheConfig
): void {
  config.ctx.waitUntil(
    (async () => {
      try {
        const artifact = await fetchFn()
        await storeInCache(artifact, config)
      } catch {
        // Swallow revalidation errors
      }
    })()
  )
}

/**
 * Build Cache-Control header for response
 */
export function getCacheControlHeader(artifact: ContractArtifact): string {
  if (artifact.verified) {
    // Verified: cache for 1 hour, SWR for 1 day
    return `public, max-age=${TTL.EDGE_MAX_AGE}, stale-while-revalidate=${TTL.STALE_WHILE_REVALIDATE}`
  }
  // Unverified: 1 hour cache, no SWR (might become verified)
  return `public, max-age=${TTL.UNVERIFIED}, must-revalidate`
}

/**
 * Delete artifact from cache (for manual invalidation)
 */
export async function deleteFromCache(
  chainId: ChainId,
  address: Address,
  config: CacheConfig
): Promise<void> {
  const key = getCacheKey(chainId, address)
  try {
    await config.r2.delete(key)
  } catch {
    // Swallow delete errors
  }
}
