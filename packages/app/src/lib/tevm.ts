/**
 * Tevm client for main thread.
 *
 * Wraps the Web Worker via Comlink for type-safe async calls.
 * State fetching goes through SW -> /rpc with auth token.
 */

import * as Comlink from 'comlink'
import type {
  ExecutionResult,
  TraceStep,
  Hash,
  Address,
  Hex,
  StateOverrides,
} from '@devtool/shared'
import type { TevmWorkerApi } from '../workers/tevm-api.js'
import { getValidToken } from './auth.js'

const BASE_CHAIN_ID = 8453

let worker: Worker | null = null
let workerApi: Comlink.Remote<TevmWorkerApi> | null = null
let initPromise: Promise<void> | null = null

/** Get or create the Tevm worker */
function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(
      new URL('../workers/tevm.worker.ts', import.meta.url),
      { type: 'module' }
    )
  }
  return worker
}

/** Get the Comlink-wrapped API */
function getApi(): Comlink.Remote<TevmWorkerApi> {
  if (!workerApi) {
    workerApi = Comlink.wrap<TevmWorkerApi>(getWorker())
  }
  return workerApi
}

/** Initialize the Tevm worker */
export async function initTevm(): Promise<void> {
  if (initPromise) return initPromise

  initPromise = (async () => {
    const api = getApi()
    const token = await getValidToken()

    // Use relative /rpc endpoint - will be routed through SW
    const rpcUrl = `/rpc/${BASE_CHAIN_ID}`

    await api.init({
      rpcUrl,
      chainId: BASE_CHAIN_ID,
      authToken: token ?? undefined,
    })
  })()

  return initPromise
}

/** Ensure worker is initialized before use */
async function ensureInit(): Promise<Comlink.Remote<TevmWorkerApi>> {
  await initTevm()
  return getApi()
}

/** Replay a historical transaction */
export async function replayTransaction(
  txHash: Hash,
  options?: { includeTrace?: boolean }
): Promise<ExecutionResult> {
  const api = await ensureInit()
  return api.replay({
    txHash,
    includeTrace: options?.includeTrace ?? false,
  })
}

/** Simulate a call */
export async function simulate(params: {
  to?: Address
  data?: Hex
  value?: bigint
  from?: Address
  gas?: bigint
  blockNumber?: number
  stateOverrides?: StateOverrides
  includeTrace?: boolean
  createAccessList?: boolean
}): Promise<ExecutionResult> {
  const api = await ensureInit()
  return api.simulate(params)
}

/** Get step trace range (for virtualized rendering) */
export async function getSteps(
  startIndex: number,
  count: number
): Promise<TraceStep[]> {
  const api = await ensureInit()
  return api.getSteps({ startIndex, count })
}

/** Get single step */
export async function getStep(index: number): Promise<TraceStep | null> {
  const api = await ensureInit()
  return api.getStep(index)
}

/** Get total step count */
export async function getStepCount(): Promise<number> {
  const api = await ensureInit()
  return api.getStepCount()
}

/** Check if worker is initialized */
export async function isInitialized(): Promise<boolean> {
  try {
    const api = getApi()
    const status = await api.getStatus()
    return status.initialized
  } catch {
    return false
  }
}

/** Reset worker state */
export async function resetTevm(): Promise<void> {
  if (workerApi) {
    await workerApi.reset()
  }
  initPromise = null
}

/** Terminate the worker */
export function terminateTevm(): void {
  if (worker) {
    worker.terminate()
    worker = null
    workerApi = null
    initPromise = null
  }
}

/** Helper: Replay and get the result with full trace for debugger */
export async function debugTransaction(txHash: Hash): Promise<ExecutionResult> {
  return replayTransaction(txHash, { includeTrace: true })
}

/** Helper: Quick simulation without trace */
export async function quickSimulate(params: {
  to: Address
  data: Hex
  from?: Address
  value?: bigint
}): Promise<ExecutionResult> {
  return simulate({
    ...params,
    includeTrace: false,
    createAccessList: false,
  })
}
