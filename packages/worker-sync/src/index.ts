/**
 * Worker Sync - Long-poll block stream and invalidation journal.
 *
 * Routes:
 * - GET /sync/blocks?cursor=<n>&epoch=<n> - Long-poll for new blocks
 * - GET /sync/status - Debug status endpoint
 * - POST /sync/block - Record new block (internal, from block processor)
 * - POST /sync/reorg - Handle reorg (internal, from block processor)
 */

import { BlockFeedDO } from './BlockFeedDO.js'

// Re-export DO class for wrangler
export { BlockFeedDO }

export interface Env {
  /** Durable Object namespace for BlockFeedDO */
  BLOCK_FEED: DurableObjectNamespace
}

/** Base chain ID (hardcoded for MVP) */
const BASE_CHAIN_ID = 8453

/** DO name for Base chain */
const DO_NAME = `chain-${BASE_CHAIN_ID}`

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)

    // Health check
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ ok: true }), {
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // All /sync/* routes go to the DO
    if (url.pathname.startsWith('/sync/')) {
      const id = env.BLOCK_FEED.idFromName(DO_NAME)
      const stub = env.BLOCK_FEED.get(id)

      // Forward request to DO with relative path
      const doUrl = new URL(url.pathname + url.search, url.origin)
      return stub.fetch(new Request(doUrl, request))
    }

    return new Response('Not Found', { status: 404 })
  },
}
