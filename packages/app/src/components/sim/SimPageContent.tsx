import type {
	EventLog,
	StateChanges,
	CallTrace as TevmCallTrace,
	ExecutionResult as TevmExecutionResult,
} from '@devtool/shared';
import { Match, Show, Switch, createEffect, createSignal } from 'solid-js';
import { type SimArtifact, type SimId, loadSim, saveSim } from '../../lib/sim-store';
import { simulate } from '../../lib/tevm';
import { type TraceCall, assignCallIds } from '../TraceTree';
import TxEvents, { type TxEvent } from '../tx/TxEvents';
import TxHeader, { type TxHeaderData } from '../tx/TxHeader';
import TxOverview, { type TxOverviewData } from '../tx/TxOverview';
import TxStateChanges, { type AccountStateChange, type StorageChange } from '../tx/TxStateChanges';
import TxTabs, { type TabId } from '../tx/TxTabs';
import TxTrace from '../tx/TxTrace';
import { ActionBar } from './ActionBar';
import { type Approval, ApprovalsList } from './ApprovalsList';
import { NetEffect, type Transfer } from './NetEffect';
import { StatusBanner } from './StatusBanner';
import { SummaryGrid } from './SummaryGrid';
import { type Warning, WarningsList } from './WarningsList';

interface Props {
	simId: SimId;
}

interface SimulationResult {
	success: boolean;
	gasUsed: bigint;
	returnData?: string;
	revertReason?: string;
	trace: TraceCall[];
	events: TxEvent[];
	stateChanges: AccountStateChange[];
}

export default function SimPageContent(props: Props) {
	const [loading, setLoading] = createSignal(true);
	const [running, setRunning] = createSignal(false);
	const [error, setError] = createSignal<string | null>(null);
	const [artifact, setArtifact] = createSignal<SimArtifact | null>(null);
	const [result, setResult] = createSignal<SimulationResult | null>(null);
	const [activeTab, setActiveTab] = createSignal<TabId>('overview');
	const [selectedCall, setSelectedCall] = createSignal<TraceCall | null>(null);
	const [selectedCallId, setSelectedCallId] = createSignal<string | null>(null);

	createEffect(() => {
		runSimulation();
	});

	async function runSimulation() {
		setLoading(true);
		setError(null);

		try {
			// Load simulation from IndexedDB
			const sim = await loadSim(props.simId);
			if (!sim) {
				setError('Simulation not found. It may have been deleted.');
				setLoading(false);
				return;
			}
			setArtifact(sim);

			// If already has result, show it (convert from stored ExecutionResult)
			if (sim.result) {
				setResult(convertExecutionResult(sim.result));
				setLoading(false);
				return;
			}

			// Execute simulation
			setLoading(false);
			setRunning(true);

			const { input } = sim;
			const tevmResult = await simulate({
				to: input.to,
				data: input.data,
				value: input.value,
				from: input.from,
				gas: input.gas,
				blockNumber: input.blockNumber,
				stateOverrides: input.stateOverrides,
				includeTrace: true,
				createAccessList: true,
			});

			// Save raw ExecutionResult back
			sim.result = tevmResult;
			await saveSim(sim);

			// Convert to UI format
			setResult(convertExecutionResult(tevmResult));
		} catch (err) {
			console.error('Simulation failed:', err);
			setError(err instanceof Error ? err.message : 'Unknown error');
		} finally {
			setLoading(false);
			setRunning(false);
		}
	}

	/** Convert Tevm CallTrace to UI TraceCall */
	function convertCallTrace(call: TevmCallTrace): TraceCall {
		return {
			type: call.type === 'CALLCODE' ? 'CALL' : call.type,
			from: call.from,
			to: call.to || '0x0000000000000000000000000000000000000000',
			function: call.functionName || call.decodedInput?.functionName,
			input: call.input,
			output: call.output,
			value: call.value.toString(),
			gasUsed: Number(call.gasUsed),
			gasProvided: Number(call.gas),
			error: call.error,
			revertReason: call.revertReason,
			depth: call.depth,
			children: call.children?.map(convertCallTrace) ?? [],
		};
	}

	/** Convert Tevm EventLog to UI TxEvent */
	function convertEventLog(log: EventLog, index: number): TxEvent {
		return {
			name: log.eventName,
			contractAddress: log.address,
			topics: log.topics as string[],
			data: log.data,
			logIndex: log.logIndex ?? index,
			decodedParams: log.decodedArgs?.map((arg) => ({
				name: arg.name || '',
				type: arg.type,
				value: String(arg.value),
				indexed: false, // decodedArgs doesn't include indexed info
			})),
		};
	}

	/** Convert Tevm StateChanges to UI AccountStateChange[] */
	function convertStateChanges(changes: StateChanges): AccountStateChange[] {
		const accountMap = new Map<string, AccountStateChange>();

		// Process balance changes
		for (const bc of changes.balances ?? []) {
			const existing = accountMap.get(bc.address) || {
				address: bc.address,
				isContract: false,
			};
			existing.balanceBefore = bc.oldBalance.toString();
			existing.balanceAfter = bc.newBalance.toString();
			accountMap.set(bc.address, existing);
		}

		// Process nonce changes
		for (const nc of changes.nonces ?? []) {
			const existing = accountMap.get(nc.address) || {
				address: nc.address,
				isContract: false,
			};
			existing.nonceBefore = Number(nc.oldNonce);
			existing.nonceAfter = Number(nc.newNonce);
			accountMap.set(nc.address, existing);
		}

		// Process storage changes
		for (const sc of changes.storage ?? []) {
			const existing = accountMap.get(sc.address) || {
				address: sc.address,
				isContract: true,
			};
			existing.isContract = true;
			const storageChange: StorageChange = {
				slot: sc.slot,
				oldValue: sc.oldValue,
				newValue: sc.newValue,
			};
			existing.storage = existing.storage || [];
			existing.storage.push(storageChange);
			accountMap.set(sc.address, existing);
		}

		// Process code changes
		for (const cc of changes.code ?? []) {
			const existing = accountMap.get(cc.address) || {
				address: cc.address,
				isContract: true,
			};
			existing.isContract = true;
			existing.codeChanged = true;
			accountMap.set(cc.address, existing);
		}

		return Array.from(accountMap.values());
	}

	/** Convert Tevm ExecutionResult to UI SimulationResult */
	function convertExecutionResult(result: TevmExecutionResult): SimulationResult {
		const traceResult: TraceCall[] = result.callTrace ? [convertCallTrace(result.callTrace)] : [];
		assignCallIds(traceResult);

		return {
			success: result.status === 'success',
			gasUsed: result.gasUsed,
			returnData: result.returnData,
			revertReason: result.revertReason,
			trace: traceResult,
			events: (result.logs ?? []).map(convertEventLog),
			stateChanges: result.stateChanges ? convertStateChanges(result.stateChanges) : [],
		};
	}

	function handleSelectCall(call: TraceCall) {
		setSelectedCall(call);
		setSelectedCallId(call.id || null);
	}

	function buildWarnings(): Warning[] {
		const warnings: Warning[] = [];
		const res = result();
		const art = artifact();
		if (!res || !art) return warnings;

		const gasLimit = BigInt(art.input.gas ?? 10000000);
		const gasPercentage = gasLimit > 0n ? Number((res.gasUsed * 100n) / gasLimit) : 0;

		if (gasPercentage > 80) {
			warnings.push({
				severity: 'warning',
				title: 'High gas usage',
				description: `Using ${gasPercentage}% of gas limit`,
			});
		}

		if (!res.success) {
			warnings.push({
				severity: 'error',
				title: 'Transaction will revert',
				description: res.revertReason || 'Execution failed',
			});
		}

		return warnings;
	}

	return (
		<div class="sim-page-content">
			<Show when={loading()}>
				<div class="loading-state">
					<div class="spinner" />
					<p>Loading simulation...</p>
				</div>
			</Show>

			<Show when={running()}>
				<div class="running-state">
					<div class="spinner" />
					<p>Running simulation...</p>
					<p class="hint">This may take a few seconds</p>
				</div>
			</Show>

			<Show when={error()}>
				<div class="error-state">
					<h1>Simulation Failed</h1>
					<p>{error()}</p>
					<div class="error-actions">
						<button type="button" class="retry-btn" onClick={runSimulation}>
							Retry
						</button>
						<a href="/app/simulate" class="btn-secondary">
							New Simulation
						</a>
					</div>
				</div>
			</Show>

			<Show when={!loading() && !running() && !error() && result() && artifact()}>
				{(() => {
					const res = result();
					const art = artifact();
					if (!res || !art) return null;
					const gasLimit = BigInt(art.input.gas ?? 10000000);
					const transfers: Transfer[] = [];
					const approvals: Approval[] = [];
					const warnings = buildWarnings();

					const headerData: TxHeaderData = {
						hash: `sim:${art.id}`,
						status: res.success ? 'success' : 'reverted',
						gasUsed: res.gasUsed,
						gasLimit: art.input.gas || BigInt(10000000),
						revertReason: res.revertReason,
						isSimulation: true,
					};

					const overviewData: TxOverviewData = {
						from: art.input.from || '0x0000000000000000000000000000000000000000',
						to: art.input.to ?? null,
						value: art.input.value || BigInt(0),
						input: art.input.data || '0x',
						nonce: 0, // Simulations don't have a nonce
						methodId: art.input.data?.slice(0, 10),
						methodName: art.input.functionName,
						decodedInput:
							art.input.args?.map((arg, i) => ({
								name: `arg${i}`,
								type: 'unknown',
								value: String(arg),
							})) || [],
						contractsInvolved: art.input.to ? [{ address: art.input.to }] : [],
						transfers: [],
					};

					const resultJson = JSON.stringify(
						{
							id: art.id,
							input: art.input,
							result: {
								success: res.success,
								gasUsed: res.gasUsed.toString(),
								revertReason: res.revertReason,
							},
						},
						null,
						2
					);

					return (
						<div class="content-state">
							<StatusBanner
								status={res.success ? 'success' : 'reverted'}
								gasUsed={res.gasUsed}
								gasLimit={gasLimit}
								revertReason={res.revertReason}
							/>

							<SummaryGrid
								netEffect={<NetEffect transfers={transfers} />}
								approvals={<ApprovalsList approvals={approvals} />}
								warnings={<WarningsList warnings={warnings} />}
							/>

							<ActionBar simId={art.id} resultJson={resultJson} />

							<TxHeader
								tx={headerData}
								onOpenDebugger={() => {
									window.location.href = `/app/sim/${art.id}/debug`;
								}}
							/>

							<TxTabs
								activeTab={activeTab()}
								onTabChange={setActiveTab}
								eventCount={res.events.length}
								stateChangeCount={res.stateChanges.length}
							>
								<Switch>
									<Match when={activeTab() === 'overview'}>
										<TxOverview
											data={overviewData}
											callTrace={res.trace}
											onSelectCall={(call) => {
												handleSelectCall(call);
												setActiveTab('trace');
											}}
										/>
									</Match>
									<Match when={activeTab() === 'trace'}>
										<TxTrace
											calls={res.trace}
											selectedCallId={selectedCallId()}
											selectedCall={selectedCall()}
											onSelectCall={handleSelectCall}
										/>
									</Match>
									<Match when={activeTab() === 'events'}>
										<TxEvents events={res.events} />
									</Match>
									<Match when={activeTab() === 'state'}>
										<TxStateChanges changes={res.stateChanges} />
									</Match>
								</Switch>
							</TxTabs>
						</div>
					);
				})()}
			</Show>

			<style>{`
				.sim-page-content {
					max-width: 1200px;
					margin: 0 auto;
				}

				.loading-state, .running-state {
					display: flex;
					flex-direction: column;
					align-items: center;
					justify-content: center;
					padding: 80px 20px;
					color: var(--color-text-muted);
				}

				.spinner {
					width: 32px;
					height: 32px;
					border: 3px solid var(--color-border);
					border-top-color: var(--color-primary);
					border-radius: 50%;
					animation: spin 1s linear infinite;
					margin-bottom: 16px;
				}

				@keyframes spin {
					to { transform: rotate(360deg); }
				}

				.hint {
					font-size: 13px;
					opacity: 0.7;
				}

				.error-state {
					text-align: center;
					padding: 80px 20px;
				}

				.error-state h1 {
					font-size: 20px;
					margin-bottom: 8px;
				}

				.error-state p {
					color: var(--color-text-muted);
					margin-bottom: 24px;
				}

				.error-actions {
					display: flex;
					justify-content: center;
					gap: 12px;
				}

				.retry-btn {
					background: var(--color-primary);
					border: none;
					border-radius: 6px;
					padding: 10px 20px;
					color: #fff;
					font-size: 14px;
					cursor: pointer;
				}

				.retry-btn:hover {
					opacity: 0.9;
				}

				.btn-secondary {
					background: var(--color-bg-panel);
					border: 1px solid var(--color-border);
					border-radius: 6px;
					padding: 10px 20px;
					color: var(--color-text);
					font-size: 14px;
					text-decoration: none;
				}

				.btn-secondary:hover {
					background: var(--color-bg-elevated);
				}

				.content-state {
					display: flex;
					flex-direction: column;
					gap: var(--space-5);
				}
			`}</style>
		</div>
	);
}
