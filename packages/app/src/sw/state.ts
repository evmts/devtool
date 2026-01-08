/**
 * Service Worker state management for sync cursor and address epochs.
 * Uses IndexedDB for persistence across SW restarts.
 */

const DB_NAME = 'devtool-sw'
const DB_VERSION = 1
const STORE_STATE = 'state'
const STORE_EPOCHS = 'epochs'

const KEY_CURSOR = 'cursor'
const KEY_HEAD = 'head'

type Address = `0x${string}`

let db: IDBDatabase | null = null

async function openDB(): Promise<IDBDatabase> {
  if (db) return db

  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)

    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      db = req.result
      resolve(db)
    }

    req.onupgradeneeded = (event) => {
      const target = event.target as IDBOpenDBRequest
      const database = target.result

      // State store: cursor, head, etc.
      if (!database.objectStoreNames.contains(STORE_STATE)) {
        database.createObjectStore(STORE_STATE)
      }

      // Epochs store: address -> blockNumber
      if (!database.objectStoreNames.contains(STORE_EPOCHS)) {
        database.createObjectStore(STORE_EPOCHS)
      }
    }
  })
}

/** Get current cursor (last block seen) */
export async function getCursor(): Promise<number | null> {
  const database = await openDB()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE_STATE, 'readonly')
    const store = tx.objectStore(STORE_STATE)
    const req = store.get(KEY_CURSOR)
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result ?? null)
  })
}

/** Set cursor (last block seen) */
export async function setCursor(blockNumber: number): Promise<void> {
  const database = await openDB()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE_STATE, 'readwrite')
    const store = tx.objectStore(STORE_STATE)
    const req = store.put(blockNumber, KEY_CURSOR)
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve()
  })
}

/** Get processed head */
export async function getHead(): Promise<number | null> {
  const database = await openDB()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE_STATE, 'readonly')
    const store = tx.objectStore(STORE_STATE)
    const req = store.get(KEY_HEAD)
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result ?? null)
  })
}

/** Set processed head */
export async function setHead(blockNumber: number): Promise<void> {
  const database = await openDB()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE_STATE, 'readwrite')
    const store = tx.objectStore(STORE_STATE)
    const req = store.put(blockNumber, KEY_HEAD)
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve()
  })
}

/** Get epoch for an address (last block it was written) */
export async function getEpoch(address: Address): Promise<number | null> {
  const database = await openDB()
  const key = address.toLowerCase()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE_EPOCHS, 'readonly')
    const store = tx.objectStore(STORE_EPOCHS)
    const req = store.get(key)
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result ?? null)
  })
}

/** Set epoch for an address */
export async function setEpoch(address: Address, blockNumber: number): Promise<void> {
  const database = await openDB()
  const key = address.toLowerCase()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE_EPOCHS, 'readwrite')
    const store = tx.objectStore(STORE_EPOCHS)
    const req = store.put(blockNumber, key)
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve()
  })
}

/** Batch update epochs for multiple addresses */
export async function setEpochs(writes: Array<{ address: Address; block: number }>): Promise<void> {
  const database = await openDB()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE_EPOCHS, 'readwrite')
    const store = tx.objectStore(STORE_EPOCHS)

    tx.onerror = () => reject(tx.error)
    tx.oncomplete = () => resolve()

    for (const { address, block } of writes) {
      store.put(block, address.toLowerCase())
    }
  })
}

/** Clear all epochs (on reset) */
export async function clearEpochs(): Promise<void> {
  const database = await openDB()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE_EPOCHS, 'readwrite')
    const store = tx.objectStore(STORE_EPOCHS)
    const req = store.clear()
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve()
  })
}

/** Reset all state (cursor, head, epochs) */
export async function resetState(): Promise<void> {
  const database = await openDB()
  return new Promise((resolve, reject) => {
    const tx = database.transaction([STORE_STATE, STORE_EPOCHS], 'readwrite')

    tx.onerror = () => reject(tx.error)
    tx.oncomplete = () => resolve()

    tx.objectStore(STORE_STATE).clear()
    tx.objectStore(STORE_EPOCHS).clear()
  })
}

/** Get all epochs as a map */
export async function getAllEpochs(): Promise<Map<string, number>> {
  const database = await openDB()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE_EPOCHS, 'readonly')
    const store = tx.objectStore(STORE_EPOCHS)
    const req = store.openCursor()
    const epochs = new Map<string, number>()

    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const cursor = req.result
      if (cursor) {
        epochs.set(cursor.key as string, cursor.value)
        cursor.continue()
      } else {
        resolve(epochs)
      }
    }
  })
}
