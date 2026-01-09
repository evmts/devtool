import { createSignal, createEffect, Show, Switch, Match } from "solid-js";
import TxHeader, { type TxHeaderData } from "../tx/TxHeader";
import TxTabs, { type TabId } from "../tx/TxTabs";
import TxOverview, { type TxOverviewData } from "../tx/TxOverview";
import TxTrace from "../tx/TxTrace";
import TxEvents, { type TxEvent } from "../tx/TxEvents";
import TxStateChanges, { type AccountStateChange } from "../tx/TxStateChanges";
import { type TraceCall, assignCallIds } from "../TraceTree";
import { loadSim, saveSim, type SimId, type SimArtifact } from "../../lib/sim-store";
import { StatusBanner } from "./StatusBanner";
import { SummaryGrid } from "./SummaryGrid";
import { NetEffect, type Transfer } from "./NetEffect";
import { ApprovalsList, type Approval } from "./ApprovalsList";
import { WarningsList, type Warning } from "./WarningsList";
import { ActionBar } from "./ActionBar";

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
	const [activeTab, setActiveTab] = createSignal<TabId>("overview");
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
				setError("Simulation not found. It may have been deleted.");
				setLoading(false);
				return;
			}
			setArtifact(sim);

			// If already has result, show it
			if (sim.result) {
				setResult(sim.result as unknown as SimulationResult);
				setLoading(false);
				return;
			}

			// Execute simulation
			setLoading(false);
			setRunning(true);

			const simResult = await executeSimulation(sim);

			// Save result back
			sim.result = simResult;
			await saveSim(sim);

			setResult(simResult);
		} catch (err) {
			console.error("Simulation failed:", err);
			setError(err instanceof Error ? err.message : "Unknown error");
		} finally {
			setLoading(false);
			setRunning(false);
		}
	}

	async function executeSimulation(sim: SimArtifact): Promise<SimulationResult> {
		// Mock simulation - in production this would call Tevm via web worker
		await new Promise(r => setTimeout(r, 1500));

		const { input } = sim;
		const isSuccess = Math.random() > 0.2; // 80% success for demo

		const traceResult: TraceCall[] = [
			{
				type: "CALL",
				from: input.from || "0x0000000000000000000000000000000000000000",
				to: input.to || "0x0000000000000000000000000000000000000000",
				function: input.functionName || "unknown",
				input: input.data || "0x",
				output: isSuccess ? "0x01" : undefined,
				value: input.value?.toString() || "0",
				gasUsed: 45000,
				gasProvided: 100000,
				error: isSuccess ? undefined : "Revert",
				revertReason: isSuccess ? undefined : "Execution reverted",
				depth: 0,
				children: [],
			},
		];

		// Assign IDs to trace calls
		assignCallIds(traceResult);

		return {
			success: isSuccess,
			gasUsed: BigInt(Math.floor(Math.random() * 100000) + 21000),
			returnData: isSuccess ? "0x0000000000000000000000000000000000000000000000000000000000000001" : undefined,
			revertReason: isSuccess ? undefined : "Execution reverted",
			trace: traceResult,
			events: isSuccess ? [
				{
					name: "SimulatedEvent",
					signature: "SimulatedEvent(address,uint256)",
					contractAddress: input.to || "0x0000000000000000000000000000000000000000",
					topics: ["0x..."],
					data: "0x...",
					logIndex: 0,
					decodedParams: [],
				},
			] : [],
			stateChanges: [
				{
					address: input.from || "0x0000000000000000000000000000000000000000",
					isContract: false,
					nonceBefore: 0,
					nonceAfter: 1,
				},
			],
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
					<div class="spinner"></div>
					<p>Loading simulation...</p>
				</div>
			</Show>

			<Show when={running()}>
				<div class="running-state">
					<div class="spinner"></div>
					<p>Running simulation...</p>
					<p class="hint">This may take a few seconds</p>
				</div>
			</Show>

			<Show when={error()}>
				<div class="error-state">
					<h1>Simulation Failed</h1>
					<p>{error()}</p>
					<div class="error-actions">
						<button type="button" class="retry-btn" onClick={runSimulation}>Retry</button>
						<a href="/app/simulate" class="btn-secondary">New Simulation</a>
					</div>
				</div>
			</Show>

			<Show when={!loading() && !running() && !error() && result() && artifact()}>
				{(() => {
					const res = result()!;
					const art = artifact()!;
					const gasLimit = BigInt(art.input.gas ?? 10000000);
					const transfers: Transfer[] = [];
					const approvals: Approval[] = [];
					const warnings = buildWarnings();

					const headerData: TxHeaderData = {
						hash: `sim:${art.id}`,
						status: res.success ? "success" : "reverted",
						gasUsed: res.gasUsed,
						gasLimit: art.input.gas || BigInt(10000000),
						revertReason: res.revertReason,
						isSimulation: true,
					};

					const overviewData: TxOverviewData = {
						from: art.input.from || "0x0000000000000000000000000000000000000000",
						to: art.input.to,
						value: art.input.value || BigInt(0),
						input: art.input.data || "0x",
						methodId: art.input.data?.slice(0, 10),
						methodName: art.input.functionName,
						decodedInput: art.input.args?.map((arg, i) => ({
							name: `arg${i}`,
							type: "unknown",
							value: String(arg),
						})) || [],
						contractsInvolved: art.input.to ? [{ address: art.input.to }] : [],
						transfers: [],
					};

					const resultJson = JSON.stringify({
						id: art.id,
						input: art.input,
						result: {
							success: res.success,
							gasUsed: res.gasUsed.toString(),
							revertReason: res.revertReason,
						},
					}, null, 2);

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

							<ActionBar
								simId={art.id}
								resultJson={resultJson}
							/>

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
									<Match when={activeTab() === "overview"}>
										<TxOverview
											data={overviewData}
											callTrace={res.trace}
											onSelectCall={(call) => {
												handleSelectCall(call);
												setActiveTab("trace");
											}}
										/>
									</Match>
									<Match when={activeTab() === "trace"}>
										<TxTrace
											calls={res.trace}
											selectedCallId={selectedCallId()}
											selectedCall={selectedCall()}
											onSelectCall={handleSelectCall}
										/>
									</Match>
									<Match when={activeTab() === "events"}>
										<TxEvents events={res.events} />
									</Match>
									<Match when={activeTab() === "state"}>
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
