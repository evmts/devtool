import type { TraceStep } from '@devtool/shared';
import { For, Show, createSignal } from 'solid-js';
import TraceTree, { type TraceCall, getCallId } from '../TraceTree';

interface TxTraceProps {
	calls: TraceCall[];
	steps?: TraceStep[];
	onSelectCall?: (call: TraceCall) => void;
	selectedCallId?: string | null;
	selectedCall?: TraceCall | null; // For displaying details panel
}

export default function TxTrace(props: TxTraceProps) {
	const [showGas, setShowGas] = createSignal(true);
	const [showStorage, setShowStorage] = createSignal(false);
	const [showLogs, setShowLogs] = createSignal(false);
	const [searchQuery, setSearchQuery] = createSignal('');
	const [filterMode, setFilterMode] = createSignal<'all' | 'calls'>('calls');

	const filteredCalls = () => {
		const query = searchQuery().toLowerCase();
		if (!query) return props.calls;

		const filterCall = (call: TraceCall): TraceCall | null => {
			const matchesSelf =
				call.function?.toLowerCase().includes(query) ||
				call.to.toLowerCase().includes(query) ||
				call.from.toLowerCase().includes(query) ||
				call.type.toLowerCase().includes(query);

			const filteredChildren = call.children
				.map(filterCall)
				.filter((c): c is TraceCall => c !== null);

			if (matchesSelf || filteredChildren.length > 0) {
				return { ...call, children: filteredChildren };
			}
			return null;
		};

		return props.calls.map(filterCall).filter((c): c is TraceCall => c !== null);
	};

	const filteredSteps = () => {
		if (!props.steps) return [];
		const query = searchQuery().toLowerCase();
		let steps = props.steps;

		if (!showStorage()) {
			steps = steps.filter((step) => step.op !== 'SLOAD' && step.op !== 'SSTORE');
		}
		if (!showLogs()) {
			steps = steps.filter((step) => !step.op.startsWith('LOG'));
		}

		if (!query) return steps;

		return steps.filter((step) => {
			const pcHex = step.pc.toString(16);
			return step.op.toLowerCase().includes(query) || pcHex.includes(query);
		});
	};

	return (
		<div>
			<div class="trace-toolbar">
				<div class="view-toggle">
					<button
						type="button"
						class="btn"
						classList={{ active: filterMode() === 'calls' }}
						onClick={() => setFilterMode('calls')}
					>
						Calls Only
					</button>
					<button
						type="button"
						class="btn"
						classList={{ active: filterMode() === 'all' }}
						onClick={() => setFilterMode('all')}
					>
						Full Trace
					</button>
				</div>

				<div class="d-flex align-items-center" style={{ gap: '8px' }}>
					<label class="form-control d-flex align-items-center" style={{ gap: '4px' }}>
						<input
							type="checkbox"
							checked={showGas()}
							onChange={(e) => setShowGas(e.currentTarget.checked)}
						/>
						Gas
					</label>
					<label class="form-control d-flex align-items-center" style={{ gap: '4px' }}>
						<input
							type="checkbox"
							checked={showStorage()}
							onChange={(e) => setShowStorage(e.currentTarget.checked)}
						/>
						Storage
					</label>
					<label class="form-control d-flex align-items-center" style={{ gap: '4px' }}>
						<input
							type="checkbox"
							checked={showLogs()}
							onChange={(e) => setShowLogs(e.currentTarget.checked)}
						/>
						Logs
					</label>
				</div>

				<div style={{ flex: '1', 'min-width': '150px', 'max-width': '300px' }}>
					<input
						type="text"
						placeholder="Search trace..."
						value={searchQuery()}
						onInput={(e) => setSearchQuery(e.currentTarget.value)}
						class="form-input"
					/>
				</div>

				<Show when={props.calls.some((c) => hasRevert(c))}>
					<button
						type="button"
						onClick={() => {
							const revertCall = findFirstRevert(props.calls);
							if (revertCall) props.onSelectCall?.(revertCall);
						}}
						class="btn btn-revert"
					>
						<svg
							width="14"
							height="14"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
						>
							<title>Revert warning</title>
							<circle cx="12" cy="12" r="10" />
							<line x1="12" y1="8" x2="12" y2="12" />
							<line x1="12" y1="16" x2="12.01" y2="16" />
						</svg>
						Jump to Revert
					</button>
				</Show>
			</div>

			<Show when={filterMode() === 'calls'}>
				<div class="trace-content">
					<TraceTree
						calls={filteredCalls()}
						onSelectCall={props.onSelectCall}
						selectedCallId={props.selectedCallId}
						showGas={showGas()}
					/>
				</div>
			</Show>

			<Show when={filterMode() === 'all'}>
				<div class="trace-content font-mono" style={{ 'font-size': '13px' }}>
					<Show
						when={props.steps && props.steps.length > 0}
						fallback={
							<div class="text-muted" style={{ padding: '16px' }}>
								Full trace is unavailable. Open the debugger for opcode stepping.
							</div>
						}
					>
						<For each={filteredSteps()}>
							{(step) => (
								<div
									class="d-flex align-items-center"
									style={{
										gap: '12px',
										padding: '4px 8px',
										'border-bottom': '1px solid var(--color-border)',
									}}
								>
									<span class="text-muted" style={{ width: '60px', 'text-align': 'right' }}>
										{step.pc.toString(16).padStart(4, '0')}
									</span>
									<span class="text-muted" style={{ width: '40px' }}>
										{step.depth}
									</span>
									<span style={{ flex: '1', 'font-weight': '500' }}>{step.op}</span>
									<Show when={showGas()}>
										<span class="text-muted" style={{ width: '80px', 'text-align': 'right' }}>
											{step.gasCost.toString()}
										</span>
									</Show>
								</div>
							)}
						</For>
					</Show>
				</div>
			</Show>

			<Show when={props.selectedCall}>
				<div class="call-details">
					<h4>Call Details</h4>
					<div class="data-grid">
						<div class="data-item">
							<div class="label">Type</div>
							<div class="value font-mono">{props.selectedCall?.type}</div>
						</div>
						<div class="data-item">
							<div class="label">From</div>
							<div class="value font-mono" style={{ 'word-break': 'break-all' }}>
								{props.selectedCall?.from}
							</div>
						</div>
						<div class="data-item">
							<div class="label">To</div>
							<div class="value font-mono" style={{ 'word-break': 'break-all' }}>
								{props.selectedCall?.to}
							</div>
						</div>
						<Show when={props.selectedCall?.function}>
							<div class="data-item">
								<div class="label">Function</div>
								<div class="value font-mono">{props.selectedCall?.function}</div>
							</div>
						</Show>
						<Show when={props.selectedCall?.value}>
							<div class="data-item">
								<div class="label">Value</div>
								<div class="value font-mono">{props.selectedCall?.value}</div>
							</div>
						</Show>
						<Show when={props.selectedCall?.gasUsed !== undefined}>
							<div class="data-item">
								<div class="label">Gas Used</div>
								<div class="value font-mono">{props.selectedCall?.gasUsed?.toLocaleString()}</div>
							</div>
						</Show>
						<Show when={props.selectedCall?.error}>
							<div class="data-item" style={{ 'grid-column': '1 / -1' }}>
								<div class="label" style={{ color: 'var(--color-error)' }}>
									Error
								</div>
								<div class="value font-mono" style={{ color: 'var(--color-error)' }}>
									{props.selectedCall?.error}
								</div>
							</div>
						</Show>
						<Show when={props.selectedCall?.revertReason}>
							<div class="data-item" style={{ 'grid-column': '1 / -1' }}>
								<div class="label" style={{ color: 'var(--color-error)' }}>
									Revert Reason
								</div>
								<div class="value font-mono" style={{ color: 'var(--color-error)' }}>
									{props.selectedCall?.revertReason}
								</div>
							</div>
						</Show>
					</div>

					<Show when={props.selectedCall?.input}>
						<div style={{ 'margin-top': '12px' }}>
							<div class="label" style={{ 'margin-bottom': '4px' }}>
								Input
							</div>
							<div
								class="input-data-view font-mono"
								style={{ 'font-size': '12px', 'max-height': '80px' }}
							>
								{props.selectedCall?.input}
							</div>
						</div>
					</Show>

					<Show when={props.selectedCall?.output}>
						<div style={{ 'margin-top': '12px' }}>
							<div class="label" style={{ 'margin-bottom': '4px' }}>
								Output
							</div>
							<div
								class="input-data-view font-mono"
								style={{ 'font-size': '12px', 'max-height': '80px' }}
							>
								{props.selectedCall?.output}
							</div>
						</div>
					</Show>
				</div>
			</Show>
		</div>
	);
}

function hasRevert(call: TraceCall): boolean {
	if (call.error || call.revertReason) return true;
	return call.children.some(hasRevert);
}

function findFirstRevert(calls: TraceCall[]): TraceCall | null {
	for (const call of calls) {
		if (call.error || call.revertReason) return call;
		const childRevert = findFirstRevert(call.children);
		if (childRevert) return childRevert;
	}
	return null;
}
