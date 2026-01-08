/**
 * Tevm Web Worker - runs EVM execution off main thread.
 *
 * Uses Tevm for tx replay, simulation, and step debugging.
 * Fetches state through /rpc endpoint with auth token.
 */

import * as Comlink from 'comlink'
import { createMemoryClient, http } from 'tevm'
import { base } from 'tevm/common'
import type { MemoryClient } from 'tevm'
import type {
  Address,
  Hex,
  ExecutionResult,
  CallTrace,
  TraceStep,
  EventLog,
  StateChanges,
  ExecutionStatus,
  CallType,
} from '@devtool/shared'
import type {
  TevmWorkerApi,
  TevmWorkerOptions,
  ReplayParams,
  SimulateParams,
  GetStepsParams,
  WorkerStatus,
} from './tevm-api.js'

let client: MemoryClient | null = null
let status: WorkerStatus = {
  initialized: false,
  chainId: 8453,
  rpcUrl: '',
}

// Store init options to recreate client after state-mutating operations
let initOptions: TevmWorkerOptions | null = null

// Cached step trace from last execution
let cachedStepTrace: TraceStep[] = []

/** Recreate client with fresh forked state (for isolation after state overrides) */
async function recreateClient(): Promise<void> {
  if (!initOptions) throw new Error('Worker not initialized')

  const { rpcUrl, authToken } = initOptions

  client = createMemoryClient({
    common: base,
    fork: {
      transport: http(rpcUrl, {
        fetchOptions: authToken ? {
          headers: { Authorization: `Bearer ${authToken}` },
        } : undefined,
      }),
    },
  })

  await client.tevmReady()
}

// Base chain ID - MVP is Base-only per CLAUDE.md constraints
const BASE_CHAIN_ID = 8453

const api: TevmWorkerApi = {
  async init(options: TevmWorkerOptions): Promise<void> {
    const { rpcUrl, chainId, authToken } = options

    // MVP: Base-only - reject other chains
    if (chainId !== undefined && chainId !== BASE_CHAIN_ID) {
      throw new Error(`Only Base (chainId ${BASE_CHAIN_ID}) is supported. Got: ${chainId}`)
    }

    try {
      // Store options for recreating client after state-mutating operations
      initOptions = options

      client = createMemoryClient({
        common: base,
        fork: {
          transport: http(rpcUrl, {
            fetchOptions: authToken ? {
              headers: { Authorization: `Bearer ${authToken}` },
            } : undefined,
          }),
        },
      })

      await client.tevmReady()

      status = {
        initialized: true,
        chainId: BASE_CHAIN_ID,
        rpcUrl,
      }
    } catch (err) {
      status.lastError = err instanceof Error ? err.message : String(err)
      throw err
    }
  },

  async replay(params: ReplayParams): Promise<ExecutionResult> {
    if (!client) throw new Error('Worker not initialized')

    const { txHash, includeTrace = false } = params

    // Fetch transaction from RPC
    const tx = await client.request({
      method: 'eth_getTransactionByHash',
      params: [txHash],
    }) as {
      from: Address
      to: Address | null
      input: Hex
      value: Hex
      gas: Hex
      blockNumber: Hex
    } | null

    if (!tx) throw new Error(`Transaction not found: ${txHash}`)

    // Get block for context (TODO: use timestamp for block context)
    await client.request({
      method: 'eth_getBlockByNumber',
      params: [tx.blockNumber, false],
    })

    // Execute with trace
    const result = await client.tevmCall({
      from: tx.from,
      to: tx.to ?? undefined,
      data: tx.input,
      value: BigInt(tx.value || '0x0'),
      gas: BigInt(tx.gas),
      createTrace: includeTrace,
      skipBalance: true,
    })

    return convertTevmResult(result, includeTrace)
  },

  async simulate(params: SimulateParams): Promise<ExecutionResult> {
    if (!client) throw new Error('Worker not initialized')

    const {
      to,
      data,
      value,
      from,
      gas,
      stateOverrides,
      includeTrace = false,
      createAccessList = false,
    } = params

    // Apply state overrides if provided
    if (stateOverrides) {
      for (const [addr, override] of Object.entries(stateOverrides)) {
        if (override.balance !== undefined) {
          await client.tevmSetAccount({
            address: addr as Address,
            balance: override.balance,
          })
        }
        if (override.nonce !== undefined) {
          await client.tevmSetAccount({
            address: addr as Address,
            nonce: override.nonce,
          })
        }
        if (override.code !== undefined) {
          await client.tevmSetAccount({
            address: addr as Address,
            deployedBytecode: override.code,
          })
        }
        if (override.state) {
          for (const [slot, val] of Object.entries(override.state)) {
            await client.setStorageAt({
              address: addr as Address,
              index: slot as Hex,
              value: val as Hex,
            })
          }
        }
      }
    }

    const result = await client.tevmCall({
      from: from ?? '0x0000000000000000000000000000000000000000' as Address,
      to,
      data,
      value,
      gas,
      createTrace: includeTrace,
      createAccessList,
      skipBalance: true,
    })

    const executionResult = convertTevmResult(result, includeTrace)

    // Reset client if state overrides were applied to ensure isolation
    if (stateOverrides && Object.keys(stateOverrides).length > 0) {
      await recreateClient()
    }

    return executionResult
  },

  async getSteps(params: GetStepsParams): Promise<TraceStep[]> {
    const { startIndex, count } = params
    return cachedStepTrace.slice(startIndex, startIndex + count)
  },

  async getStep(index: number): Promise<TraceStep | null> {
    return cachedStepTrace[index] ?? null
  },

  async getStepCount(): Promise<number> {
    return cachedStepTrace.length
  },

  async getStatus(): Promise<WorkerStatus> {
    return status
  },

  async reset(): Promise<void> {
    cachedStepTrace = []
    client = null
    initOptions = null
    status = {
      initialized: false,
      chainId: 8453,
      rpcUrl: '',
    }
  },
}

/** Convert Tevm result to our ExecutionResult schema */
function convertTevmResult(result: any, hasTrace: boolean): ExecutionResult {
  const status: ExecutionStatus = result.errors?.length
    ? (result.errors[0]?.message?.includes('revert') ? 'revert' : 'error')
    : 'success'

  const callTrace = convertCallTrace(result)
  const stateChanges = extractStateChanges(result)

  // Cache step trace for later retrieval
  if (hasTrace && result.trace) {
    cachedStepTrace = result.trace.map((step: any, index: number) => ({
      index,
      pc: step.pc,
      op: step.op,
      gas: BigInt(step.gas),
      gasCost: BigInt(step.gasCost ?? 0),
      depth: step.depth,
      stack: step.stack ?? [],
      memory: step.memory,
      storage: step.storage,
      returnData: step.returnData,
      error: step.error,
    }))
  } else {
    cachedStepTrace = []
  }

  return {
    status,
    returnData: result.rawData ?? '0x',
    revertReason: extractRevertReason(result),
    error: result.errors?.[0]?.message,
    gasUsed: BigInt(result.executionGasUsed ?? 0),
    gasRefund: result.gasRefund ? BigInt(result.gasRefund) : undefined,
    callTrace,
    logs: convertLogs(result.logs ?? []),
    stateChanges,
    stepTrace: hasTrace ? cachedStepTrace : undefined,
    accessList: result.accessList,
    createdAddress: result.createdAddress,
  }
}

function convertCallTrace(result: any): CallTrace {
  return {
    type: (result.to ? 'CALL' : 'CREATE') as CallType,
    from: result.from ?? '0x0000000000000000000000000000000000000000',
    to: result.to,
    input: result.data ?? '0x',
    output: result.rawData,
    value: BigInt(result.value ?? 0),
    gas: BigInt(result.gas ?? 0),
    gasUsed: BigInt(result.executionGasUsed ?? 0),
    error: result.errors?.[0]?.message,
    revertReason: extractRevertReason(result),
    children: [], // TODO: extract nested calls
    depth: 0,
    createdAddress: result.createdAddress,
  }
}

function convertLogs(logs: any[]): EventLog[] {
  return logs.map((log, index) => ({
    address: log.address,
    topics: log.topics ?? [],
    data: log.data ?? '0x',
    logIndex: index,
  }))
}

function extractStateChanges(_result: any): StateChanges {
  // TODO: implement state diff extraction from Tevm result
  return {
    storage: [],
    balances: [],
    nonces: [],
    code: [],
  }
}

function extractRevertReason(result: any): string | undefined {
  if (!result.errors?.length) return undefined

  const err = result.errors[0]
  if (err?.message?.includes('revert')) {
    // Try to extract reason from error message
    const match = err.message.match(/reverted with reason string '(.+)'/)
    if (match) return match[1]
    return err.message
  }

  return undefined
}

Comlink.expose(api)
