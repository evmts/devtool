import { describe, expect, it, vi } from 'vitest'
import { LongPollManager } from '../long-poll.js'

describe('long-poll manager', () => {
  it('resolves false on timeout', async () => {
    vi.useFakeTimers()
    const manager = new LongPollManager()
    const waitPromise = manager.wait(1000)
    vi.advanceTimersByTime(1000)
    await expect(waitPromise).resolves.toBe(false)
    vi.useRealTimers()
  })

  it('notifies all waiters', async () => {
    vi.useFakeTimers()
    const manager = new LongPollManager()
    const p1 = manager.wait(1000)
    const p2 = manager.wait(1000)
    manager.notifyAll()
    await expect(Promise.all([p1, p2])).resolves.toEqual([true, true])
    vi.useRealTimers()
  })
})
