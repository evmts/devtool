/**
 * Main Service Worker entry point.
 * Root scope (/) for offline, caching, and sync coordination.
 */

import {
  cacheFirst,
  networkFirst,
  staleWhileRevalidate,
  isCacheFirst,
  isApiRequest,
  isPageRequest,
  offlineFallback,
  cleanupCaches,
  getCacheNames,
  cacheRpcResponse,
  getCachedRpcResponse,
} from './cache.js'
import { startSyncLoop, stopSyncLoop, setAuthToken, onSyncEvent } from './sync.js'
import { getEpoch } from './state.js'

declare const self: ServiceWorkerGlobalScope

// Version for cache busting
const SW_VERSION = '1.0.0'

/** Install event - precache critical assets */
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      // Skip waiting to activate immediately
      await self.skipWaiting()

      // Precache the offline fallback page (no precache needed for Astro builds)
      const cache = await caches.open('pages-v1')
      // Just ensure cache exists, Astro assets are hashed and cached on request
      console.log(`[SW ${SW_VERSION}] Installed`)
    })()
  )
})

/** Activate event - cleanup old caches, claim clients */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Cleanup old caches
      await cleanupCaches(getCacheNames())

      // Take control of all clients immediately
      await self.clients.claim()

      // Start sync loop
      startSyncLoop()

      console.log(`[SW ${SW_VERSION}] Activated`)
    })()
  )
})

/** Fetch event - route to appropriate strategy */
self.addEventListener('fetch', (event) => {
  const request = event.request

  // Skip non-GET/POST (we only cache GET, but handle POST for RPC)
  if (request.method !== 'GET' && request.method !== 'POST') {
    return
  }

  // Skip cross-origin requests
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) {
    return
  }

  // Handle RPC requests specially (POST with epoch-aware caching)
  if (url.pathname.includes('/rpc/') && request.method === 'POST') {
    event.respondWith(handleRpcRequest(request))
    return
  }

  // Skip non-cacheable paths
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/m')) {
    return
  }

  // Static assets - cache first
  if (isCacheFirst(request)) {
    event.respondWith(cacheFirst(request))
    return
  }

  // API calls (sync, contracts) - network first
  if (isApiRequest(request)) {
    event.respondWith(networkFirst(request))
    return
  }

  // Page navigations - stale while revalidate
  if (isPageRequest(request)) {
    event.respondWith(handlePageRequest(request))
    return
  }

  // Default: network first for unknown routes
  event.respondWith(networkFirst(request))
})

/** Handle RPC requests with epoch-aware caching */
async function handleRpcRequest(request: Request): Promise<Response> {
  // Try cache first for RPC
  const cached = await getCachedRpcResponse(request)
  if (cached) {
    return cached
  }

  // Attach auth token if available
  const authToken = await getAuthTokenFromClients()
  const headers = new Headers(request.headers)
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`)
  }

  // Add epoch header for server-side cache key
  const body = await request.clone().text()
  try {
    const parsed = JSON.parse(body)
    const params = parsed.params ?? []
    if (params[0] && typeof params[0] === 'string' && params[0].startsWith('0x')) {
      const epoch = await getEpoch(params[0].toLowerCase() as `0x${string}`) ?? 0
      headers.set('X-Tevm-Epoch', String(epoch))
    }
  } catch {
    // Ignore parse errors
  }

  try {
    const response = await fetch(request.url, {
      method: 'POST',
      headers,
      body,
    })

    // Handle 401 - retry once after token refresh
    if (response.status === 401) {
      const newToken = await requestTokenRefresh()
      if (newToken) {
        headers.set('Authorization', `Bearer ${newToken}`)
        const retryResponse = await fetch(request.url, {
          method: 'POST',
          headers,
          body,
        })
        if (retryResponse.ok) {
          await cacheRpcResponse(request, retryResponse)
        }
        return retryResponse
      }
    }

    // Cache successful responses
    if (response.ok) {
      await cacheRpcResponse(request, response)
    }

    return response
  } catch {
    // Return cached if available, otherwise error
    const fallback = await getCachedRpcResponse(request)
    if (fallback) return fallback

    return new Response(JSON.stringify({ error: 'offline' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

/** Handle page requests with offline fallback */
async function handlePageRequest(request: Request): Promise<Response> {
  try {
    return await staleWhileRevalidate(request)
  } catch {
    return offlineFallback()
  }
}

/** Get auth token from client windows via postMessage - queries all clients */
async function getAuthTokenFromClients(): Promise<string | null> {
  const clients = await self.clients.matchAll({ type: 'window' })
  if (clients.length === 0) return null

  // Query all clients in parallel, return first non-null token
  const tokenPromises = clients.map((client) =>
    new Promise<string | null>((resolve) => {
      const channel = new MessageChannel()
      channel.port1.onmessage = (event) => {
        resolve(event.data?.token ?? null)
      }
      setTimeout(() => resolve(null), 1000)
      client.postMessage({ type: 'GET_TOKEN' }, [channel.port2])
    })
  )

  const results = await Promise.all(tokenPromises)
  return results.find((t) => t !== null) ?? null
}

/** Request token refresh from client - queries all clients */
async function requestTokenRefresh(): Promise<string | null> {
  const clients = await self.clients.matchAll({ type: 'window' })
  if (clients.length === 0) return null

  // Request refresh from all clients, return first non-null
  const refreshPromises = clients.map((client) =>
    new Promise<string | null>((resolve) => {
      const channel = new MessageChannel()
      channel.port1.onmessage = (event) => {
        resolve(event.data?.token ?? null)
      }
      setTimeout(() => resolve(null), 5000)
      client.postMessage({ type: 'REFRESH_TOKEN' }, [channel.port2])
    })
  )

  const results = await Promise.all(refreshPromises)
  return results.find((t) => t !== null) ?? null
}

/** Handle messages from clients */
self.addEventListener('message', (event) => {
  const { type, payload } = event.data ?? {}

  switch (type) {
    case 'SET_TOKEN':
      setAuthToken(payload?.token ?? null)
      break

    case 'START_SYNC':
      startSyncLoop()
      break

    case 'STOP_SYNC':
      stopSyncLoop()
      break

    case 'SKIP_WAITING':
      self.skipWaiting()
      break
  }
})

/** Broadcast sync events to all clients */
onSyncEvent('block', (data) => {
  broadcastToClients({ type: 'SYNC_BLOCK', payload: data })
})

onSyncEvent('reset', (data) => {
  broadcastToClients({ type: 'SYNC_RESET', payload: data })
})

onSyncEvent('error', (data) => {
  broadcastToClients({ type: 'SYNC_ERROR', payload: data })
})

/** Broadcast message to all window clients */
async function broadcastToClients(message: unknown): Promise<void> {
  const clients = await self.clients.matchAll({ type: 'window' })
  for (const client of clients) {
    client.postMessage(message)
  }
}

console.log(`[SW ${SW_VERSION}] Script loaded`)
