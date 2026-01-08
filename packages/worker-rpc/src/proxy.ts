/**
 * Upstream Alchemy proxy for JSON-RPC requests.
 * Handles single and batch requests to Alchemy.
 */

import type { JsonRpcRequest, JsonRpcResponse, JsonRpcBatchResponse } from '@devtool/shared'

const ALCHEMY_BASE_URL = 'https://base-mainnet.g.alchemy.com/v2'

export type ProxyConfig = {
  apiKey: string
  timeout?: number // ms, default 30000
}

export type ProxyResult<T> =
  | { ok: true; result: T }
  | { ok: false; error: string; status?: number }

/** Build Alchemy URL for chain */
export function buildAlchemyUrl(apiKey: string): string {
  return `${ALCHEMY_BASE_URL}/${apiKey}`
}

/** Proxy single JSON-RPC request to Alchemy */
export async function proxyRequest(
  config: ProxyConfig,
  request: JsonRpcRequest
): Promise<ProxyResult<JsonRpcResponse>> {
  const timeout = config.timeout ?? 30000
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeout)

  try {
    const response = await fetch(buildAlchemyUrl(config.apiKey), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      return {
        ok: false,
        error: `Upstream error: ${response.status}`,
        status: response.status,
      }
    }

    const result = (await response.json()) as JsonRpcResponse
    return { ok: true, result }
  } catch (err) {
    clearTimeout(timeoutId)
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: false, error: 'Request timeout' }
    }
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' }
  }
}

/** Proxy batch JSON-RPC request to Alchemy */
export async function proxyBatchRequest(
  config: ProxyConfig,
  requests: readonly JsonRpcRequest[]
): Promise<ProxyResult<JsonRpcBatchResponse>> {
  const timeout = config.timeout ?? 30000
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeout)

  try {
    const response = await fetch(buildAlchemyUrl(config.apiKey), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requests),
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      return {
        ok: false,
        error: `Upstream error: ${response.status}`,
        status: response.status,
      }
    }

    const results = (await response.json()) as JsonRpcBatchResponse
    return { ok: true, result: results }
  } catch (err) {
    clearTimeout(timeoutId)
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: false, error: 'Request timeout' }
    }
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' }
  }
}

/** Extract result from JSON-RPC response, returns undefined for errors */
export function extractResult(response: JsonRpcResponse): unknown {
  if ('error' in response) return undefined
  return response.result
}
