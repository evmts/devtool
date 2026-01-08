import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import type { ContractArtifact } from '@devtool/shared'
import { toAddress, asChainId, asTimestamp } from '@devtool/shared'
import {
  getCacheControlHeader,
  getCacheKey,
  getFromCache,
  scheduleRevalidation,
  storeInCache,
} from '../cache.js'

class MemoryR2Bucket {
  private store = new Map<string, { body: string; customMetadata?: Record<string, string> }>()

  async get(key: string) {
    const entry = this.store.get(key)
    if (!entry) return null
    return {
      customMetadata: entry.customMetadata,
      json: async () => JSON.parse(entry.body),
    }
  }

  async put(
    key: string,
    body: string,
    options?: { customMetadata?: Record<string, string> }
  ): Promise<void> {
    this.store.set(key, { body, customMetadata: options?.customMetadata })
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key)
  }
}

describe('contracts cache', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2024-01-01T00:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const verifiedArtifact: ContractArtifact = {
    address: toAddress('0x1234567890abcdef1234567890abcdef12345678'),
    chainId: asChainId(8453),
    verified: true,
    fetchedAt: asTimestamp(1704067200),
    abi: [],
  }

  const unverifiedArtifact: ContractArtifact = {
    address: toAddress('0x1234567890abcdef1234567890abcdef12345678'),
    chainId: asChainId(8453),
    verified: false,
    fetchedAt: asTimestamp(1704067200),
  }

  it('builds cache keys and cache-control headers', () => {
    expect(getCacheKey(asChainId(8453), verifiedArtifact.address)).toBe(
      'contracts/8453/0x1234567890abcdef1234567890abcdef12345678'
    )
    expect(getCacheControlHeader(verifiedArtifact)).toBe(
      'public, max-age=3600, stale-while-revalidate=86400'
    )
    expect(getCacheControlHeader(unverifiedArtifact)).toBe(
      'public, max-age=3600, must-revalidate'
    )
  })

  it('stores and retrieves fresh artifacts', async () => {
    const r2 = new MemoryR2Bucket()
    const ctx = { waitUntil: (_promise: Promise<unknown>) => {} } as ExecutionContext
    await storeInCache(verifiedArtifact, { r2: r2 as unknown as R2Bucket, ctx })
    const cached = await getFromCache(
      verifiedArtifact.chainId,
      verifiedArtifact.address,
      { r2: r2 as unknown as R2Bucket, ctx }
    )
    expect(cached).toEqual({ artifact: verifiedArtifact, needsRevalidation: false })
  })

  it('expires unverified artifacts after TTL', async () => {
    const r2 = new MemoryR2Bucket()
    const ctx = { waitUntil: (_promise: Promise<unknown>) => {} } as ExecutionContext
    await storeInCache(unverifiedArtifact, { r2: r2 as unknown as R2Bucket, ctx })

    vi.advanceTimersByTime(60 * 60 * 1000 + 1000)
    const cached = await getFromCache(
      unverifiedArtifact.chainId,
      unverifiedArtifact.address,
      { r2: r2 as unknown as R2Bucket, ctx }
    )
    expect(cached).toBeNull()
  })

  it('serves stale verified artifacts within SWR window', async () => {
    const r2 = new MemoryR2Bucket()
    const ctx = { waitUntil: (_promise: Promise<unknown>) => {} } as ExecutionContext
    await storeInCache(verifiedArtifact, { r2: r2 as unknown as R2Bucket, ctx })

    vi.advanceTimersByTime(7 * 24 * 60 * 60 * 1000 + 1000)
    const cached = await getFromCache(
      verifiedArtifact.chainId,
      verifiedArtifact.address,
      { r2: r2 as unknown as R2Bucket, ctx }
    )
    expect(cached).toEqual({ artifact: verifiedArtifact, needsRevalidation: true })
  })

  it('schedules background revalidation', async () => {
    const r2 = new MemoryR2Bucket()
    const pending: Array<Promise<unknown>> = []
    const ctx = {
      waitUntil: (promise: Promise<unknown>) => {
        pending.push(promise)
      },
    } as ExecutionContext

    const updatedArtifact: ContractArtifact = {
      ...verifiedArtifact,
      name: 'Updated',
    }

    scheduleRevalidation(
      verifiedArtifact.chainId,
      verifiedArtifact.address,
      async () => updatedArtifact,
      { r2: r2 as unknown as R2Bucket, ctx }
    )

    await Promise.all(pending)
    const cached = await getFromCache(
      verifiedArtifact.chainId,
      verifiedArtifact.address,
      { r2: r2 as unknown as R2Bucket, ctx }
    )
    expect(cached?.artifact).toEqual(updatedArtifact)
  })
})
