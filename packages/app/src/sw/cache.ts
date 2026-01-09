/**
 * Service Worker caching strategies.
 * - Static assets: cache-first (immutable with hash)
 * - API calls: network-first with fallback
 * - Pages: stale-while-revalidate
 */

import { getEpoch } from './state.js'

// Cache names
const CACHE_STATIC = 'static-v1'
const CACHE_PAGES = 'pages-v1'
const CACHE_API = 'api-v1'

// Patterns for routing
const STATIC_PATTERN = /\.(js|css|woff2?|png|jpg|svg|ico)$/
const API_PATTERNS = ["/rpc/", "/sync/", "/contracts/", "/api/data/"];
const PAGE_PATTERNS = ['/app/']

type Address = `0x${string}`

/** Determine cache name for a request */
export function getCacheName(request: Request): string | null {
  const url = new URL(request.url)

  if (STATIC_PATTERN.test(url.pathname)) {
    return CACHE_STATIC
  }

  for (const pattern of API_PATTERNS) {
    if (url.pathname.includes(pattern)) {
      return CACHE_API
    }
  }

  for (const pattern of PAGE_PATTERNS) {
    if (url.pathname.startsWith(pattern)) {
      return CACHE_PAGES
    }
  }

  return null
}

/** Check if request should use cache-first strategy */
export function isCacheFirst(request: Request): boolean {
  const url = new URL(request.url)
  // Static assets with hashes are immutable
  return STATIC_PATTERN.test(url.pathname)
}

/** Check if request is an API call */
export function isApiRequest(request: Request): boolean {
  const url = new URL(request.url)
  return API_PATTERNS.some(p => url.pathname.includes(p))
}

/** Check if request is a page navigation */
export function isPageRequest(request: Request): boolean {
  return request.mode === 'navigate' || request.headers.get('Accept')?.includes('text/html') === true
}

/**
 * Cache-first strategy for static assets.
 * Returns cached response or fetches and caches.
 * Only caches GET requests (Cache API restriction).
 */
export async function cacheFirst(request: Request): Promise<Response> {
  const cache = await caches.open(CACHE_STATIC)
  const cached = await cache.match(request)

  if (cached) return cached

  const response = await fetch(request)

  // Cache API only supports GET requests
  if (response.ok && request.method === 'GET') {
    cache.put(request, response.clone())
  }

  return response
}

/**
 * Network-first strategy for API calls.
 * Falls back to cache on network failure.
 * Only caches GET requests (Cache API restriction).
 */
export async function networkFirst(request: Request): Promise<Response> {
  const cache = await caches.open(CACHE_API)

  try {
    const response = await fetch(request)

    // Cache API only supports GET requests
    if (response.ok && request.method === 'GET') {
      cache.put(request, response.clone())
    }

    return response
  } catch {
    const cached = await cache.match(request)
    if (cached) return cached

    return new Response(JSON.stringify({ error: 'offline' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}

/**
 * Stale-while-revalidate for pages.
 * Returns cached immediately, updates cache in background.
 * Only caches GET requests (Cache API restriction).
 */
export async function staleWhileRevalidate(request: Request): Promise<Response> {
  const cache = await caches.open(CACHE_PAGES)
  const cached = await cache.match(request)

  const fetchPromise = fetch(request).then(response => {
    // Cache API only supports GET requests
    if (response.ok && request.method === 'GET') {
      cache.put(request, response.clone())
    }
    return response
  })

  return cached ?? fetchPromise
}

/** Simple hash for cache key generation */
async function hashString(str: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(str)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Build cache key URL for RPC requests with epoch.
 * Cache key includes epoch to auto-invalidate on state changes.
 * Returns a valid URL for Cache API compatibility.
 */
export async function getRpcCacheKey(request: Request): Promise<string> {
  const url = new URL(request.url)
  const body = await request.clone().text()

  // Extract address from RPC params if present
  let epoch = 0
  try {
    const parsed = JSON.parse(body)
    const params = parsed.params ?? []
    // eth_getStorageAt, eth_getCode, eth_getBalance first param is address
    if (params[0] && typeof params[0] === 'string' && params[0].startsWith('0x')) {
      const address = params[0].toLowerCase() as Address
      epoch = await getEpoch(address) ?? 0
    }
  } catch {
    // Ignore parse errors, use epoch 0
  }

  // Hash the body to create URL-safe cache key
  const bodyHash = await hashString(body)
  return `https://cache.local${url.pathname}?h=${bodyHash}&e=${epoch}`
}

/**
 * Cache RPC response with epoch-aware key.
 */
export async function cacheRpcResponse(
  request: Request,
  response: Response
): Promise<void> {
  const cache = await caches.open(CACHE_API)
  const key = await getRpcCacheKey(request)
  await cache.put(new Request(key), response.clone())
}

/**
 * Get cached RPC response.
 */
export async function getCachedRpcResponse(request: Request): Promise<Response | undefined> {
  const cache = await caches.open(CACHE_API)
  const key = await getRpcCacheKey(request)
  return cache.match(new Request(key))
}

/** Offline fallback page */
export function offlineFallback(): Response {
  return new Response(
    `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Offline - Base Explorer</title>
  <style>
    body {
      font-family: system-ui, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
      background: #1a1a1a;
      color: #e0e0e0;
    }
    .container {
      text-align: center;
      padding: 2rem;
    }
    h1 { margin-bottom: 1rem; }
    p { color: #888; }
  </style>
</head>
<body>
  <div class="container">
    <h1>You're offline</h1>
    <p>Check your connection and try again.</p>
  </div>
</body>
</html>`,
    {
      status: 200,
      headers: { 'Content-Type': 'text/html' }
    }
  )
}

/** Delete old caches on activation */
export async function cleanupCaches(currentCaches: string[]): Promise<void> {
  const keys = await caches.keys()
  await Promise.all(
    keys
      .filter(key => !currentCaches.includes(key))
      .map(key => caches.delete(key))
  )
}

/** Get all cache names in use */
export function getCacheNames(): string[] {
  return [CACHE_STATIC, CACHE_PAGES, CACHE_API]
}
