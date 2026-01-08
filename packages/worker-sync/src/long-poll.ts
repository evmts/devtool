/**
 * Long-poll request management.
 * Holds requests until new blocks arrive or timeout.
 */

/** Default long-poll timeout (20s) */
export const LONG_POLL_TIMEOUT_MS = 20_000

/** Max concurrent waiters per DO (prevent resource exhaustion) */
export const MAX_WAITERS = 100

/** Waiter entry for pending request */
type Waiter = {
  resolve: (notified: boolean) => void
  timeoutId: number
}

/**
 * LongPollManager holds requests waiting for new blocks.
 * When a new block is processed, all waiters are notified.
 */
export class LongPollManager {
  private waiters: Map<number, Waiter> = new Map()
  private nextId = 0

  /** Number of active waiters */
  get count(): number {
    return this.waiters.size
  }

  /**
   * Wait for notification or timeout.
   * Returns true if notified, false if timed out.
   */
  async wait(timeoutMs: number = LONG_POLL_TIMEOUT_MS): Promise<boolean> {
    if (this.waiters.size >= MAX_WAITERS) {
      // Reject if too many waiters (graceful degradation)
      return false
    }

    const id = this.nextId++

    return new Promise<boolean>((resolve) => {
      const timeoutId = setTimeout(() => {
        this.waiters.delete(id)
        resolve(false)
      }, timeoutMs)

      const waiter: Waiter = {
        resolve: (notified: boolean) => {
          clearTimeout(timeoutId)
          this.waiters.delete(id)
          resolve(notified)
        },
        timeoutId: timeoutId as unknown as number,
      }

      this.waiters.set(id, waiter)
    })
  }

  /** Notify all waiters (called when new block processed) */
  notifyAll(): void {
    for (const waiter of this.waiters.values()) {
      waiter.resolve(true)
    }
    this.waiters.clear()
  }

  /** Cancel all waiters, resolving with false (called on DO hibernation/cleanup) */
  cancelAll(): void {
    for (const waiter of this.waiters.values()) {
      waiter.resolve(false)
    }
    this.waiters.clear()
  }
}
