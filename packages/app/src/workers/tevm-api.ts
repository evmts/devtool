/**
 * Tevm Web Worker API types.
 * Shared between worker and main thread via Comlink.
 */

import type {
  Address,
  Hash,
  Hex,
  ExecutionResult,
  TraceStep,
  StateOverrides,
} from '@devtool/shared'

/** Worker initialization options */
export type TevmWorkerOptions = {
  /** RPC endpoint URL */
  rpcUrl: string
  /** Chain ID (default: 8453 = Base) */
  chainId?: number
  /** Auth token for RPC */
  authToken?: string
}

/** Replay transaction params */
export type ReplayParams = {
  txHash: Hash
  /** Include full step trace (default: false) */
  includeTrace?: boolean
}

/** Simulate call params */
export type SimulateParams = {
  to?: Address
  data?: Hex
  value?: bigint
  from?: Address
  gas?: bigint
  /** Block to simulate at (default: latest) */
  blockNumber?: number
  /** State overrides */
  stateOverrides?: StateOverrides
  /** Include full step trace (default: false) */
  includeTrace?: boolean
  /** Generate access list */
  createAccessList?: boolean
}

/** Get step range params */
export type GetStepsParams = {
  startIndex: number
  count: number
}

/** Worker status */
export type WorkerStatus = {
  initialized: boolean
  chainId: number
  rpcUrl: string
  lastError?: string
}

/** API exposed by worker via Comlink */
export type TevmWorkerApi = {
  /** Initialize Tevm client */
  init(options: TevmWorkerOptions): Promise<void>

  /** Replay a historical transaction */
  replay(params: ReplayParams): Promise<ExecutionResult>

  /** Simulate a call */
  simulate(params: SimulateParams): Promise<ExecutionResult>

  /** Get step trace range (for virtualized rendering) */
  getSteps(params: GetStepsParams): Promise<TraceStep[]>

  /** Get single step */
  getStep(index: number): Promise<TraceStep | null>

  /** Get total step count from last execution */
  getStepCount(): Promise<number>

  /** Get worker status */
  getStatus(): Promise<WorkerStatus>

  /** Clear cached state */
  reset(): Promise<void>
}
