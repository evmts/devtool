import type { Address, CallTrace, EventLog, Hash } from '@devtool/shared';
import { Match, Show, Switch, createEffect, createSignal } from 'solid-js';
import { fetchContractArtifact, fetchContractArtifacts } from '../../lib/contracts';
import {
	decodeInputForOverview,
	mapExecutionContracts,
	mapExecutionEvents,
	mapExecutionStateChanges,
	mapExecutionTrace,
	methodIdFromInput,
} from '../../lib/execution-ui';
import { getBlockByNumber, getTransactionByHash, getTransactionReceipt } from '../../lib/rpc';
import { replayTransaction } from '../../lib/tevm';
import { type TraceCall, assignCallIds } from '../TraceTree';
import TxEvents, { type TxEvent } from './TxEvents';
import TxHeader, { type TxHeaderData } from './TxHeader';
import TxOverview, { type TxOverviewData } from './TxOverview';
import TxStateChanges, { type AccountStateChange } from './TxStateChanges';
import TxTabs, { type TabId } from './TxTabs';
import TxTrace from './TxTrace';

interface Props {
	hash: Hash;
}

interface TxData {
	header: TxHeaderData;
	overview: TxOverviewData;
	trace: TraceCall[];
	events: TxEvent[];
	stateChanges: AccountStateChange[];
}

function hexToNumber(value?: string | null): number | undefined {
	if (!value) return undefined;
	return Number.parseInt(value, 16);
}

function hexToBigInt(value?: string | null): bigint | undefined {
	if (!value) return undefined;
	return BigInt(value);
}

function collectExecutionAddresses(
	callTrace: CallTrace | null,
	logs: readonly EventLog[],
	to?: string | null
): Address[] {
	const addresses = new Set<Address>();
	if (to) addresses.add(to.toLowerCase() as Address);

	if (callTrace) {
		const walk = (call: CallTrace) => {
			if (call.to) addresses.add(call.to.toLowerCase() as Address);
			if (call.createdAddress) {
				addresses.add(call.createdAddress.toLowerCase() as Address);
			}
			for (const child of call.children) {
				walk(child);
			}
		};
		walk(callTrace);
	}

	for (const log of logs) {
		addresses.add(log.address.toLowerCase() as Address);
	}

	return Array.from(addresses);
}

async function fetchTxData(hash: Hash): Promise<TxData> {
	const tx = await getTransactionByHash(hash);
	if (!tx) {
		throw new Error('Transaction not found');
	}

	const receipt = await getTransactionReceipt(hash);
	const block = tx.blockNumber ? await getBlockByNumber(tx.blockNumber) : null;

	const status: TxHeaderData['status'] = receipt?.status
		? receipt.status === '0x1' || receipt.status === '0x01'
			? 'success'
			: 'reverted'
		: 'pending';

	const gasUsed = hexToBigInt(receipt?.gasUsed);
	const gasLimit = hexToBigInt(tx.gas);
	const effectiveGasPrice = hexToBigInt(receipt?.effectiveGasPrice) ?? hexToBigInt(tx.gasPrice);

	let trace: TraceCall[] = [];
	let events: TxEvent[] = [];
	let stateChanges: AccountStateChange[] = [];
	let contractsInvolved: TxOverviewData['contractsInvolved'];
	let methodName: string | undefined;
	let decodedInput: TxOverviewData['decodedInput'];
	let revertReason: string | undefined;

	try {
		const execution = await replayTransaction(hash, { includeTrace: false });
		const addresses = collectExecutionAddresses(execution.callTrace, execution.logs, tx.to);
		const artifacts = await fetchContractArtifacts(addresses);

		trace = mapExecutionTrace(execution.callTrace, artifacts);
		events = mapExecutionEvents(execution.logs, artifacts);
		stateChanges = mapExecutionStateChanges(execution.stateChanges, artifacts);
		contractsInvolved = mapExecutionContracts(execution.callTrace, execution.logs, artifacts);
		revertReason = execution.revertReason;

		if (tx.to) {
			const artifact =
				artifacts.get(tx.to.toLowerCase() as Address) ??
				(await fetchContractArtifact(tx.to.toLowerCase() as Address));
			const decoded = decodeInputForOverview(artifact?.abi, tx.input);
			methodName = decoded.methodName;
			decodedInput = decoded.decodedInput;
		}
	} catch {
		if (tx.to) {
			const artifact = await fetchContractArtifact(tx.to.toLowerCase() as Address);
			const decoded = decodeInputForOverview(artifact?.abi, tx.input);
			methodName = decoded.methodName;
			decodedInput = decoded.decodedInput;
		}
	}

	const overview: TxOverviewData = {
		from: tx.from,
		to: tx.to,
		value: BigInt(tx.value),
		input: tx.input,
		nonce: Number.parseInt(tx.nonce, 16),
		methodId: methodIdFromInput(tx.input),
		methodName,
		decodedInput,
		contractsInvolved,
	};

	const header: TxHeaderData = {
		hash,
		status,
		blockNumber: hexToNumber(tx.blockNumber),
		timestamp: block ? hexToNumber(block.timestamp) : undefined,
		gasUsed,
		gasLimit,
		effectiveGasPrice,
		revertReason,
	};

	return { header, overview, trace, events, stateChanges };
}

export default function TxPageContent(props: Props) {
	const [loading, setLoading] = createSignal(true);
	const [error, setError] = createSignal<string | null>(null);
	const [txData, setTxData] = createSignal<TxData | null>(null);
	const [activeTab, setActiveTab] = createSignal<TabId>('overview');

	async function loadTx() {
		setLoading(true);
		setError(null);

		try {
			const data = await fetchTxData(props.hash);
			assignCallIds(data.trace); // Assign stable IDs for selection/rendering
			setTxData(data);
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Failed to load transaction');
		} finally {
			setLoading(false);
		}
	}

	createEffect(() => {
		loadTx();
	});

	const handleOpenDebugger = () => {
		window.location.href = `/app/tx/${props.hash}/debug`;
	};

	return (
		<div class="tx-page-content">
			<Show when={loading()}>
				<div class="loading-state">
					<div class="spinner" />
					<p>Loading transaction...</p>
				</div>
			</Show>

			<Show when={error()}>
				<div class="error-state">
					<h1>Transaction Not Found</h1>
					<p>{error()}</p>
					<button type="button" class="retry-btn" onClick={loadTx}>
						Retry
					</button>
					<a href="/app" class="back-link">
						Back to Dashboard
					</a>
				</div>
			</Show>

			<Show when={!loading() && !error() && txData()}>
				{(data) => (
					<>
						<TxHeader tx={data().header} onOpenDebugger={handleOpenDebugger} />
						<TxTabs
							activeTab={activeTab()}
							onTabChange={setActiveTab}
							eventCount={data().events.length}
							stateChangeCount={data().stateChanges.length}
						/>
						<div class="tab-content">
							<Switch>
								<Match when={activeTab() === 'overview'}>
									<TxOverview data={data().overview} callTrace={data().trace} />
								</Match>
								<Match when={activeTab() === 'trace'}>
									<TxTrace calls={data().trace} />
								</Match>
								<Match when={activeTab() === 'events'}>
									<TxEvents events={data().events} />
								</Match>
								<Match when={activeTab() === 'state'}>
									<TxStateChanges changes={data().stateChanges} />
								</Match>
							</Switch>
						</div>
					</>
				)}
			</Show>
		</div>
	);
}
