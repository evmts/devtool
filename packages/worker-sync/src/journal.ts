/**
 * Write-set journal for coarse invalidation.
 * Stores per-block write sets with 256 block retention.
 */

import type { WriteSetWire } from '@devtool/shared'

/** Max blocks to retain in journal */
export const JOURNAL_RETENTION = 256

/** Journal entry stored in DO storage */
export type JournalEntry = {
  readonly block: number
  readonly addresses: readonly string[]
}

/**
 * Journal manages write-set entries with bounded retention.
 * Uses DurableObjectStorage for persistence.
 */
export class Journal {
  constructor(private readonly storage: DurableObjectStorage) {}

  /** Storage key for journal entry */
  private key(block: number): string {
    return `journal:${block}`
  }

  /** Add write-set for a block */
  async put(block: number, addresses: readonly string[]): Promise<void> {
    const entry: JournalEntry = { block, addresses }
    await this.storage.put(this.key(block), entry)
  }

  /** Get write-set for a block (returns undefined if not found) */
  async get(block: number): Promise<JournalEntry | undefined> {
    return this.storage.get<JournalEntry>(this.key(block))
  }

  /** Get write-sets for block range [start, end] inclusive */
  async getRange(start: number, end: number): Promise<WriteSetWire[]> {
    if (start > end) return []

    const keys: string[] = []
    for (let b = start; b <= end; b++) {
      keys.push(this.key(b))
    }

    const entries = await this.storage.get<JournalEntry>(keys)
    const result: WriteSetWire[] = []

    for (let b = start; b <= end; b++) {
      const entry = entries.get(this.key(b))
      if (entry) {
        result.push({
          block: entry.block,
          addresses: entry.addresses as readonly `0x${string}`[],
        })
      }
    }

    return result
  }

  /** Truncate journal entries older than oldest retained (keeps exactly 256 blocks including head) */
  async truncate(head: number): Promise<void> {
    const oldest = this.oldestRetainedBlock(head)
    if (oldest <= 0) return

    // List all journal keys and delete old ones
    const allEntries = await this.storage.list<JournalEntry>({ prefix: 'journal:' })
    const toDelete: string[] = []

    for (const [key, entry] of allEntries) {
      if (entry.block < oldest) {
        toDelete.push(key)
      }
    }

    if (toDelete.length > 0) {
      await this.storage.delete(toDelete)
    }
  }

  /** Check if cursor is within journal retention window (256 blocks including head) */
  isWithinRetention(cursor: number, head: number): boolean {
    return cursor >= this.oldestRetainedBlock(head)
  }

  /** Get oldest block in retention window (head - 255 to retain exactly 256 blocks) */
  oldestRetainedBlock(head: number): number {
    return Math.max(0, head - JOURNAL_RETENTION + 1)
  }
}
