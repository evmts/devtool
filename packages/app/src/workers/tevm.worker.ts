/**
 * Tevm Web Worker - runs EVM execution off main thread.
 *
 * Uses Tevm for tx replay, simulation, and step debugging.
 * Fetches state through /rpc endpoint with auth token.
 */

import { isAddress } from '@devtool/shared';
import type {
	Address,
	BalanceChange,
	CallTrace,
	CallType,
	CodeChange,
	EventLog,
	ExecutionResult,
	ExecutionStatus,
	Hex,
	NonceChange,
	StateChanges,
	StorageChange,
	TraceStep,
} from '@devtool/shared';
import * as Comlink from 'comlink';
import { http, createMemoryClient } from 'tevm';
import type { CallResult, MemoryClient } from 'tevm';
import type { TraceCall as TevmTraceCall } from 'tevm';
import { base } from 'tevm/common';
import type {
	GetStepsParams,
	ReplayParams,
	SimulateParams,
	TevmWorkerApi,
	TevmWorkerOptions,
	WorkerStatus,
} from './tevm-api.js';

let client: MemoryClient | null = null;
let status: WorkerStatus = {
	initialized: false,
	chainId: 8453,
	rpcUrl: '',
};

// Store init options to recreate client after state-mutating operations
let initOptions: TevmWorkerOptions | null = null;

// Cached step trace from last execution
let cachedStepTrace: TraceStep[] = [];

type CallInput = {
	from: Address;
	to?: Address;
	data?: Hex;
	value?: bigint;
	gas?: bigint;
	gasPrice?: bigint;
	blockTag?: bigint;
};

/** Known block tag keywords that should not be prefixed */
const BLOCK_TAG_KEYWORDS = ['latest', 'earliest', 'pending', 'finalized', 'safe'];

/** Convert block tag to hex string for RPC */
function toBlockTag(blockTag: bigint | string | number | undefined): string {
	if (blockTag === undefined) return 'latest';
	if (typeof blockTag === 'string') {
		// Known keywords should be returned as-is
		if (BLOCK_TAG_KEYWORDS.includes(blockTag)) return blockTag;
		// Already hex-prefixed
		if (blockTag.startsWith('0x')) return blockTag;
		// Assume numeric string, prefix with 0x
		return `0x${blockTag}`;
	}
	// Convert number/bigint to hex
	return `0x${BigInt(blockTag).toString(16)}`;
}

/** Recreate client with fresh forked state (for isolation after state overrides) */
async function recreateClient(): Promise<void> {
	if (!initOptions) throw new Error('Worker not initialized');

	const { rpcUrl, authToken } = initOptions;

	client = createMemoryClient({
		common: base,
		fork: {
			transport: http(rpcUrl, {
				fetchOptions: authToken
					? {
							headers: { Authorization: `Bearer ${authToken}` },
						}
					: undefined,
			}),
		},
	});

	await client.tevmReady();
}

// Base chain ID - MVP is Base-only per CLAUDE.md constraints
const BASE_CHAIN_ID = 8453;

const api: TevmWorkerApi = {
	async init(options: TevmWorkerOptions): Promise<void> {
		const { rpcUrl, chainId, authToken } = options;

		// MVP: Base-only - reject other chains
		if (chainId !== undefined && chainId !== BASE_CHAIN_ID) {
			throw new Error(`Only Base (chainId ${BASE_CHAIN_ID}) is supported. Got: ${chainId}`);
		}

		try {
			// Store options for recreating client after state-mutating operations
			initOptions = options;

			client = createMemoryClient({
				common: base,
				fork: {
					transport: http(rpcUrl, {
						fetchOptions: authToken
							? {
									headers: { Authorization: `Bearer ${authToken}` },
								}
							: undefined,
					}),
				},
			});

			await client.tevmReady();

			status = {
				initialized: true,
				chainId: BASE_CHAIN_ID,
				rpcUrl,
			};
		} catch (err) {
			status.lastError = err instanceof Error ? err.message : String(err);
			throw err;
		}
	},

	async replay(params: ReplayParams): Promise<ExecutionResult> {
		if (!client || !initOptions) throw new Error('Worker not initialized');

		const { txHash, includeTrace = false } = params;

		// Fetch transaction from RPC
		const tx = (await client.request({
			method: 'eth_getTransactionByHash',
			params: [txHash],
		})) as {
			from: Address;
			to: Address | null;
			input: Hex;
			value: Hex;
			gas: Hex;
			blockNumber: Hex;
			gasPrice?: Hex;
		} | null;

		if (!tx) throw new Error(`Transaction not found: ${txHash}`);

		const blockNumber = tx.blockNumber ? BigInt(tx.blockNumber) : undefined;

		// Fork at the block BEFORE the transaction to get correct pre-state
		// Transaction executed in block N, so we need state from block N-1
		const forkBlock = blockNumber !== undefined ? blockNumber - 1n : undefined;

		if (forkBlock !== undefined) {
			// Reset client to fork at the correct block for accurate replay
			const { rpcUrl, authToken } = initOptions;
			client = createMemoryClient({
				common: base,
				fork: {
					blockTag: forkBlock,
					transport: http(rpcUrl, {
						fetchOptions: authToken
							? {
									headers: { Authorization: `Bearer ${authToken}` },
								}
							: undefined,
					}),
				},
			});
			await client.tevmReady();
		}

		const callInput: CallInput = {
			from: tx.from,
			to: tx.to ?? undefined,
			data: tx.input,
			value: BigInt(tx.value || '0x0'),
			gas: BigInt(tx.gas),
			gasPrice: tx.gasPrice ? BigInt(tx.gasPrice) : undefined,
			blockTag: blockNumber,
		};

		const callTrace = await fetchCallTrace(callInput);
		const stateChanges = await fetchStateChanges(callInput);

		// Execute with trace
		const result = await client.tevmCall({
			...callInput,
			createTrace: includeTrace,
			skipBalance: true,
		});

		return convertTevmResult(result, callInput, includeTrace, {
			callTrace: callTrace ?? convertFallbackCallTrace(result, callInput),
			stateChanges,
			rootAddress: callInput.to,
		});
	},

	async simulate(params: SimulateParams): Promise<ExecutionResult> {
		if (!client) throw new Error('Worker not initialized');

		const {
			to,
			data,
			value,
			from,
			gas,
			blockNumber,
			stateOverrides,
			includeTrace = false,
			createAccessList = false,
		} = params;

		// Apply state overrides if provided
		if (stateOverrides) {
			for (const [addr, override] of Object.entries(stateOverrides)) {
				if (override.balance !== undefined) {
					await client.tevmSetAccount({
						address: addr as Address,
						balance: override.balance,
					});
				}
				if (override.nonce !== undefined) {
					await client.tevmSetAccount({
						address: addr as Address,
						nonce: override.nonce,
					});
				}
				if (override.code !== undefined) {
					await client.tevmSetAccount({
						address: addr as Address,
						deployedBytecode: override.code,
					});
				}
				if (override.state) {
					for (const [slot, val] of Object.entries(override.state)) {
						await client.setStorageAt({
							address: addr as Address,
							index: slot as Hex,
							value: val as Hex,
						});
					}
				}
				if (override.stateDiff) {
					for (const [slot, val] of Object.entries(override.stateDiff)) {
						await client.setStorageAt({
							address: addr as Address,
							index: slot as Hex,
							value: val as Hex,
						});
					}
				}
			}
		}

		const callInput: CallInput = {
			from: from ?? ('0x0000000000000000000000000000000000000000' as Address),
			to,
			data,
			value,
			gas,
			blockTag: blockNumber !== undefined ? BigInt(blockNumber) : undefined,
		};

		const callTrace = await fetchCallTrace(callInput);
		const stateChanges = await fetchStateChanges(callInput);

		const result = await client.tevmCall({
			...callInput,
			createTrace: includeTrace,
			createAccessList,
			skipBalance: true,
		});

		const executionResult = convertTevmResult(result, callInput, includeTrace, {
			callTrace: callTrace ?? convertFallbackCallTrace(result, callInput),
			stateChanges,
			rootAddress: callInput.to,
		});

		// Reset client if state overrides were applied to ensure isolation
		if (stateOverrides && Object.keys(stateOverrides).length > 0) {
			await recreateClient();
		}

		return executionResult;
	},

	async getSteps(params: GetStepsParams): Promise<TraceStep[]> {
		const { startIndex, count } = params;
		return cachedStepTrace.slice(startIndex, startIndex + count);
	},

	async getStep(index: number): Promise<TraceStep | null> {
		return cachedStepTrace[index] ?? null;
	},

	async getStepCount(): Promise<number> {
		return cachedStepTrace.length;
	},

	async getStatus(): Promise<WorkerStatus> {
		return status;
	},

	async reset(): Promise<void> {
		cachedStepTrace = [];
		client = null;
		initOptions = null;
		status = {
			initialized: false,
			chainId: 8453,
			rpcUrl: '',
		};
	},
};

const EMPTY_STATE_CHANGES: StateChanges = {
	storage: [],
	balances: [],
	nonces: [],
	code: [],
};

/** Type guard for struct log step */
function isStructLog(step: unknown): step is {
	pc: number;
	op: string;
	gas: bigint;
	gasCost?: bigint;
	depth: number;
	stack?: readonly string[];
	memory?: string;
	storage?: Record<string, string>;
	returnData?: string;
	error?: { error: string; errorType: string } | string;
} {
	if (typeof step !== 'object' || step === null) return false;
	const s = step as Record<string, unknown>;
	return typeof s.pc === 'number' && typeof s.op === 'string' && typeof s.depth === 'number';
}

/** Convert Tevm result to our ExecutionResult schema */
function convertTevmResult(
	result: CallResult,
	callInput: CallInput,
	hasTrace: boolean,
	extras?: { callTrace?: CallTrace; stateChanges?: StateChanges; rootAddress?: Address }
): ExecutionResult {
	const execStatus: ExecutionStatus = result.errors?.length
		? result.errors[0]?.message?.includes('revert')
			? 'revert'
			: 'error'
		: 'success';

	const callTrace = extras?.callTrace ?? convertFallbackCallTrace(result, callInput);
	const stateChanges = extras?.stateChanges ?? EMPTY_STATE_CHANGES;

	// Cache step trace for later retrieval
	// Handle both array format (direct trace) and structLogs format
	const traceSteps = Array.isArray(result.trace) ? result.trace : result.trace?.structLogs;

	if (hasTrace && traceSteps) {
		const rawSteps: TraceStep[] = [];
		for (let i = 0; i < traceSteps.length; i++) {
			const step = traceSteps[i];
			if (!isStructLog(step)) continue;
			const stepError = step.error;
			let errorMsg: string | undefined;
			if (typeof stepError === 'object' && stepError !== null) {
				errorMsg = stepError.error ?? stepError.errorType;
			} else if (typeof stepError === 'string') {
				errorMsg = stepError;
			}
			rawSteps.push({
				index: i,
				pc: step.pc,
				op: step.op,
				gas: BigInt(step.gas),
				gasCost: BigInt(step.gasCost ?? 0),
				depth: step.depth,
				stack: step.stack ? (step.stack.map((s) => s as Hex) as Hex[]) : [],
				memory: step.memory as Hex | undefined,
				storage: step.storage as Record<Hex, Hex> | undefined,
				returnData: step.returnData as Hex | undefined,
				error: errorMsg,
			});
		}
		cachedStepTrace = attachFrameAddresses(rawSteps, extras?.rootAddress);
	} else {
		cachedStepTrace = [];
	}

	// Convert accessList from Record<Address, Set<Hex>> to AccessList format
	let accessList: { address: Address; storageKeys: readonly Hex[] }[] | undefined;
	if (result.accessList) {
		accessList = Object.entries(result.accessList).map(([addr, slots]) => ({
			address: addr as Address,
			storageKeys: Array.from(slots) as Hex[],
		}));
	}

	return {
		status: execStatus,
		returnData: result.rawData ?? '0x',
		revertReason: extractRevertReason(result),
		error: result.errors?.[0]?.message,
		gasUsed: BigInt(result.executionGasUsed ?? 0),
		gasRefund: result.gasRefund ? BigInt(result.gasRefund) : undefined,
		callTrace,
		logs: convertLogs(result.logs ?? []),
		stateChanges,
		stepTrace: hasTrace ? cachedStepTrace : undefined,
		accessList,
		createdAddress: result.createdAddress as Address | undefined,
	};
}

function normalizeStackAddress(value: string | undefined): Address | null {
	if (!value || !value.startsWith('0x')) return null;
	const stripped = value.slice(2).padStart(40, '0');
	const addr = `0x${stripped.slice(-40)}`.toLowerCase() as Address;
	return isAddress(addr) ? addr : null;
}

function attachFrameAddresses(steps: TraceStep[], rootAddress?: Address): TraceStep[] {
	const frameStack: Array<Address | null> = [rootAddress ?? null];
	let currentDepth = 0;
	let previousStep: TraceStep | null = null;

	return steps.map((step) => {
		if (step.depth > currentDepth) {
			let nextAddress: Address | null = null;
			if (previousStep && previousStep.depth === step.depth - 1) {
				if (['CALL', 'STATICCALL', 'DELEGATECALL', 'CALLCODE'].includes(previousStep.op)) {
					nextAddress = normalizeStackAddress(previousStep.stack?.[1]);
				}
			}

			for (let d = currentDepth + 1; d <= step.depth; d++) {
				frameStack[d] = nextAddress;
			}
		} else if (step.depth < currentDepth) {
			frameStack.length = step.depth + 1;
		}

		currentDepth = step.depth;

		const address = frameStack[step.depth] ?? undefined;
		previousStep = step;

		return address ? { ...step, address } : step;
	});
}

function convertFallbackCallTrace(result: CallResult, callInput: CallInput): CallTrace {
	return {
		type: (callInput.to ? 'CALL' : 'CREATE') as CallType,
		from: callInput.from ?? ('0x0000000000000000000000000000000000000000' as Address),
		to: callInput.to,
		input: callInput.data ?? '0x',
		output: result.rawData,
		value: BigInt(callInput.value ?? 0),
		gas: BigInt(callInput.gas ?? 0),
		gasUsed: BigInt(result.executionGasUsed ?? 0),
		error: result.errors?.[0]?.message,
		revertReason: extractRevertReason(result),
		children: [],
		depth: 0,
		createdAddress: result.createdAddress as Address | undefined,
	};
}

/** Type for Tevm Log */
interface TevmLog {
	readonly address: `0x${string}`;
	readonly topics: readonly Hex[];
	readonly data: Hex;
}

function convertLogs(logs: readonly TevmLog[]): EventLog[] {
	return logs.map((log, index) => ({
		address: log.address as Address,
		topics: log.topics ? [...log.topics] : [],
		data: log.data ?? '0x',
		logIndex: index,
	}));
}

function extractRevertReason(result: CallResult): string | undefined {
	if (!result.errors?.length) return undefined;

	const err = result.errors[0];
	if (err?.message?.includes('revert')) {
		// Try to extract reason from error message
		const match = err.message.match(/reverted with reason string '(.+)'/);
		if (match) return match[1];
		return err.message;
	}

	return undefined;
}

async function fetchCallTrace(input: CallInput): Promise<CallTrace | null> {
	if (!client) return null;

	try {
		// debug_traceCall expects [callObject, blockTag?, tracerOptions]
		// Using type assertion for non-standard RPC method
		const trace = (await (client.request as (req: unknown) => Promise<unknown>)({
			method: 'debug_traceCall',
			params: [
				{
					from: input.from,
					to: input.to,
					data: input.data,
					value: input.value,
					gas: input.gas,
					gasPrice: input.gasPrice,
				},
				toBlockTag(input.blockTag),
				{ tracer: 'callTracer' },
			],
		})) as { calls?: TevmTraceCall[] } & TevmTraceCall;

		return convertCallTrace(trace, 0);
	} catch {
		return null;
	}
}

async function fetchStateChanges(input: CallInput): Promise<StateChanges> {
	if (!client) return EMPTY_STATE_CHANGES;

	try {
		// debug_traceCall expects [callObject, blockTag?, tracerOptions]
		// Using type assertion for non-standard RPC method
		const result = (await (client.request as (req: unknown) => Promise<unknown>)({
			method: 'debug_traceCall',
			params: [
				{
					from: input.from,
					to: input.to,
					data: input.data,
					value: input.value,
					gas: input.gas,
					gasPrice: input.gasPrice,
				},
				toBlockTag(input.blockTag),
				{
					tracer: 'prestateTracer',
					tracerConfig: { diffMode: true },
				},
			],
		})) as {
			pre: Record<string, { balance: Hex; nonce: number; code: Hex; storage: Record<Hex, Hex> }>;
			post: Record<
				string,
				Partial<{ balance: Hex; nonce: number; code: Hex; storage: Record<Hex, Hex> }>
			>;
		};

		return convertPrestateDiff(result);
	} catch {
		return EMPTY_STATE_CHANGES;
	}
}

function convertCallTrace(trace: TevmTraceCall, depth: number): CallTrace {
	const children = (trace.calls ?? []).map((call) => convertCallTrace(call, depth + 1));
	const callType = trace.type as CallType;
	const createdAddress = callType === 'CREATE' || callType === 'CREATE2' ? trace.to : undefined;

	return {
		type: callType,
		from: trace.from as Address,
		to: trace.to as Address | undefined,
		input: trace.input ?? '0x',
		output: trace.output ?? '0x',
		value: trace.value ?? 0n,
		gas: trace.gas ?? 0n,
		gasUsed: trace.gasUsed ?? 0n,
		error: trace.error,
		revertReason: trace.revertReason,
		children,
		depth,
		createdAddress: createdAddress as Address | undefined,
	};
}

function convertPrestateDiff(result: {
	pre: Record<string, { balance: Hex; nonce: number; code: Hex; storage: Record<Hex, Hex> }>;
	post: Record<
		string,
		Partial<{ balance: Hex; nonce: number; code: Hex; storage: Record<Hex, Hex> }>
	>;
}): StateChanges {
	// Use mutable arrays internally, cast to readonly on return
	const storage: StorageChange[] = [];
	const balances: BalanceChange[] = [];
	const nonces: NonceChange[] = [];
	const code: CodeChange[] = [];

	// Default values for newly created/first-touched accounts
	const ZERO_BALANCE = '0x0' as Hex;
	const ZERO_NONCE = 0;
	const EMPTY_CODE = '0x' as Hex;

	for (const [address, postState] of Object.entries(result.post)) {
		const preState = result.pre[address];

		// Handle balance changes (including new accounts)
		const oldBalance = preState?.balance ?? ZERO_BALANCE;
		if (postState.balance && postState.balance !== oldBalance) {
			balances.push({
				address: address as Address,
				oldBalance: BigInt(oldBalance),
				newBalance: BigInt(postState.balance),
				reason: 'other',
			});
		}

		// Handle nonce changes (including new accounts)
		const oldNonce = preState?.nonce ?? ZERO_NONCE;
		if (postState.nonce !== undefined && postState.nonce !== oldNonce) {
			nonces.push({
				address: address as Address,
				oldNonce: BigInt(oldNonce),
				newNonce: BigInt(postState.nonce),
			});
		}

		// Handle code changes (including new contracts)
		const oldCode = preState?.code ?? EMPTY_CODE;
		if (postState.code && postState.code !== oldCode) {
			code.push({
				address: address as Address,
				oldCode,
				newCode: postState.code,
			});
		}

		// Handle storage changes
		if (postState.storage) {
			for (const [slot, newValue] of Object.entries(postState.storage)) {
				const oldValue = preState?.storage?.[slot as Hex] ?? ('0x0' as Hex);
				if (newValue !== oldValue) {
					storage.push({
						address: address as Address,
						slot: slot as Hex,
						oldValue,
						newValue: newValue as Hex,
					});
				}
			}
		}
	}

	return { storage, balances, nonces, code };
}

Comlink.expose(api);
