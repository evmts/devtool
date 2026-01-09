import { For, Show, createSignal } from 'solid-js';

export interface TraceCall {
	type: 'CALL' | 'STATICCALL' | 'DELEGATECALL' | 'CREATE' | 'CREATE2' | 'SELFDESTRUCT';
	from: string;
	to: string;
	function?: string;
	input?: string;
	output?: string;
	value?: string;
	gasUsed?: number;
	gasProvided?: number;
	error?: string;
	revertReason?: string;
	children: TraceCall[];
	depth: number;
	id?: string; // Stable identifier for selection
}

// Generate a stable ID for a call based on its path in the tree
export function getCallId(call: TraceCall, parentPath = '', siblingIndex = 0): string {
	if (call.id) return call.id;
	const toSuffix = call.to ? call.to.slice(-8) : 'create';
	return `${parentPath}/${siblingIndex}-${call.depth}-${call.type}-${toSuffix}-${call.function || 'unknown'}`;
}

// Recursively assign stable IDs to all calls in the trace tree
export function assignCallIds(calls: TraceCall[], parentPath = ''): void {
	calls.forEach((call, index) => {
		call.id = getCallId(call, parentPath, index);
		if (call.children.length > 0) {
			assignCallIds(call.children, call.id);
		}
	});
}

interface TraceTreeProps {
	calls: TraceCall[];
	onSelectCall?: (call: TraceCall) => void;
	selectedCallId?: string | null;
	showGas?: boolean;
}

function CallIcon(props: { type: TraceCall['type']; hasError: boolean }) {
	return (
		<span class={`trace-icon trace-icon-${props.type}`} classList={{ 'has-error': props.hasError }}>
			{props.type === 'CALL'
				? 'C'
				: props.type === 'STATICCALL'
					? 'S'
					: props.type === 'DELEGATECALL'
						? 'D'
						: props.type === 'CREATE' || props.type === 'CREATE2'
							? '+'
							: props.type === 'SELFDESTRUCT'
								? 'X'
								: '?'}
		</span>
	);
}

function formatAddress(address: string): string {
	if (!address) return '???';
	return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function formatGas(gas: number | undefined): string {
	if (gas === undefined) return '';
	if (gas >= 1_000_000) return `${(gas / 1_000_000).toFixed(1)}M`;
	if (gas >= 1_000) return `${(gas / 1_000).toFixed(1)}K`;
	return gas.toString();
}

function TraceNode(props: {
	call: TraceCall;
	onSelect?: (call: TraceCall) => void;
	selectedCallId?: string | null;
	showGas?: boolean;
	parentPath?: string;
	siblingIndex?: number;
}) {
	// Use pre-assigned ID if available, otherwise compute it
	const callId = () =>
		props.call.id || getCallId(props.call, props.parentPath || '', props.siblingIndex || 0);
	const isSelected = () => props.selectedCallId === callId();
	const [expanded, setExpanded] = createSignal(true);
	const hasChildren = () => props.call.children.length > 0;
	const hasError = () => !!props.call.error || !!props.call.revertReason;

	const handleSelect = () => props.onSelect?.(props.call);

	return (
		<div class="trace-node">
			<button
				type="button"
				class="trace-row"
				classList={{
					selected: isSelected(),
					'has-error': hasError(),
				}}
				style={{ 'padding-left': `${props.call.depth * 20 + 8}px` }}
				onClick={handleSelect}
			>
				<Show when={hasChildren()} fallback={<span class="trace-indent" />}>
					<button
						type="button"
						class="trace-expander"
						classList={{ expanded: expanded() }}
						onClick={(e) => {
							e.stopPropagation();
							setExpanded(!expanded());
						}}
						aria-label={expanded() ? 'Collapse' : 'Expand'}
					>
						<svg
							width="12"
							height="12"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							aria-hidden="true"
						>
							<title>{expanded() ? 'Collapse' : 'Expand'}</title>
							<polyline points="9 18 15 12 9 6" />
						</svg>
					</button>
				</Show>

				<CallIcon type={props.call.type} hasError={hasError()} />

				<span class="trace-label font-mono">{props.call.function || props.call.type}</span>

				<span class="trace-address font-mono">{formatAddress(props.call.to)}</span>

				<Show when={props.showGas && props.call.gasUsed !== undefined}>
					<span class="trace-gas font-mono">{formatGas(props.call.gasUsed)} gas</span>
				</Show>

				<Show when={hasError()}>
					<span class="trace-revert-badge">REVERT</span>
				</Show>
			</button>

			<Show when={expanded() && hasChildren()}>
				<div class="trace-children">
					<For each={props.call.children}>
						{(child, index) => (
							<TraceNode
								call={child}
								onSelect={props.onSelect}
								selectedCallId={props.selectedCallId}
								showGas={props.showGas}
								parentPath={callId()}
								siblingIndex={index()}
							/>
						)}
					</For>
				</div>
			</Show>
		</div>
	);
}

export default function TraceTree(props: TraceTreeProps) {
	return (
		<div class="trace-tree">
			<For each={props.calls}>
				{(call, index) => (
					<TraceNode
						call={call}
						onSelect={props.onSelectCall}
						selectedCallId={props.selectedCallId}
						showGas={props.showGas}
						siblingIndex={index()}
					/>
				)}
			</For>
			<Show when={props.calls.length === 0}>
				<div class="trace-empty">No calls in trace</div>
			</Show>
		</div>
	);
}
