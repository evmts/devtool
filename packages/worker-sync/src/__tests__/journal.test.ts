import { describe, expect, it } from 'vitest'
import { Journal, JOURNAL_RETENTION } from '../journal.js'

class MemoryStorage {
  private store = new Map<string, unknown>()

  async get<T>(key: string | string[]): Promise<T | Map<string, T>> {
    if (Array.isArray(key)) {
      const result = new Map<string, T>()
      for (const k of key) {
        if (this.store.has(k)) {
          result.set(k, this.store.get(k) as T)
        }
      }
      return result
    }
    return this.store.get(key) as T
  }

  async put(key: string, value: unknown): Promise<void> {
    this.store.set(key, value)
  }

  async delete(keys: string | string[]): Promise<void> {
    if (Array.isArray(keys)) {
      for (const key of keys) {
        this.store.delete(key)
      }
      return
    }
    this.store.delete(keys)
  }

  async list<T>({ prefix }: { prefix?: string } = {}): Promise<Map<string, T>> {
    const result = new Map<string, T>()
    for (const [key, value] of this.store) {
      if (!prefix || key.startsWith(prefix)) {
        result.set(key, value as T)
      }
    }
    return result
  }
}

describe('journal', () => {
  it('stores and retrieves entries', async () => {
    const storage = new MemoryStorage()
    const journal = new Journal(storage as unknown as DurableObjectStorage)
    await journal.put(1, ['0xabc'])
    const entry = await journal.get(1)
    expect(entry).toEqual({ block: 1, addresses: ['0xabc'] })
  })

  it('returns ranges in order and skips missing entries', async () => {
    const storage = new MemoryStorage()
    const journal = new Journal(storage as unknown as DurableObjectStorage)
    await journal.put(1, ['0x1'])
    await journal.put(3, ['0x3'])
    const range = await journal.getRange(1, 3)
    expect(range).toEqual([
      { block: 1, addresses: ['0x1'] },
      { block: 3, addresses: ['0x3'] },
    ])
  })

  it('truncates entries outside retention window', async () => {
    const storage = new MemoryStorage()
    const journal = new Journal(storage as unknown as DurableObjectStorage)
    const head = JOURNAL_RETENTION + 44

    for (let i = 1; i <= head; i++) {
      await journal.put(i, [`0x${i.toString(16)}`])
    }

    await journal.truncate(head)
    const entries = await storage.list({ prefix: 'journal:' })
    expect(entries.size).toBe(JOURNAL_RETENTION)
    expect(entries.has('journal:44')).toBe(false)
    expect(entries.has('journal:45')).toBe(true)
  })

  it('computes retention bounds', () => {
    const storage = new MemoryStorage()
    const journal = new Journal(storage as unknown as DurableObjectStorage)
    expect(journal.oldestRetainedBlock(10)).toBe(0)
    expect(journal.isWithinRetention(5, 10)).toBe(true)
    expect(journal.isWithinRetention(0, JOURNAL_RETENTION)).toBe(false)
  })
})
