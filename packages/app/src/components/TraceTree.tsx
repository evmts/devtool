import { createSignal, For, Show } from "solid-js";

export interface TraceCall {
	type: "CALL" | "STATICCALL" | "DELEGATECALL" | "CREATE" | "CREATE2" | "SELFDESTRUCT";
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
export function getCallId(call: TraceCall, parentPath = "", siblingIndex = 0): string {
	if (call.id) return call.id;
	const toSuffix = call.to ? call.to.slice(-8) : "create";
	return `${parentPath}/${siblingIndex}-${call.depth}-${call.type}-${toSuffix}-${call.function || "unknown"}`;
}

// Recursively assign stable IDs to all calls in the trace tree
export function assignCallIds(calls: TraceCall[], parentPath = ""): void {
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

function CallIcon(props: { type: TraceCall["type"]; hasError: boolean }) {
	const colors: Record<string, string> = {
		CALL: "var(--color-primary)",
		STATICCALL: "#8b5cf6",
		DELEGATECALL: "#f59e0b",
		CREATE: "var(--color-success)",
		CREATE2: "var(--color-success)",
		SELFDESTRUCT: "var(--color-error)",
	};
	const color = props.hasError ? "var(--color-error)" : colors[props.type] || "var(--color-text-muted)";

	return (
		<span
			style={{
				width: "16px",
				height: "16px",
				"border-radius": "3px",
				background: color,
				display: "inline-flex",
				"align-items": "center",
				"justify-content": "center",
				"font-size": "9px",
				"font-weight": "600",
				color: "#fff",
				"flex-shrink": "0",
			}}
		>
			{props.type === "CALL" ? "C" :
			 props.type === "STATICCALL" ? "S" :
			 props.type === "DELEGATECALL" ? "D" :
			 props.type === "CREATE" || props.type === "CREATE2" ? "+" :
			 props.type === "SELFDESTRUCT" ? "X" : "?"}
		</span>
	);
}

function formatAddress(address: string): string {
	if (!address) return "???";
	return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function formatGas(gas: number | undefined): string {
	if (gas === undefined) return "";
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
	const callId = () => props.call.id || getCallId(props.call, props.parentPath || "", props.siblingIndex || 0);
	const isSelected = () => props.selectedCallId === callId();
	const [expanded, setExpanded] = createSignal(true);
	const hasChildren = () => props.call.children.length > 0;
	const hasError = () => !!props.call.error || !!props.call.revertReason;

	return (
		<div class="trace-node">
			<div
				class="trace-row"
				classList={{
					selected: isSelected(),
					"has-error": hasError(),
				}}
				style={{
					display: "flex",
					"align-items": "center",
					gap: "8px",
					padding: "6px 8px",
					"padding-left": `${props.call.depth * 20 + 8}px`,
					cursor: "pointer",
					background: isSelected() ? "var(--color-bg-panel)" : "transparent",
					"border-left": hasError() ? "2px solid var(--color-error)" : "2px solid transparent",
				}}
				onClick={() => props.onSelect?.(props.call)}
			>
				<Show when={hasChildren()}>
					<button
						type="button"
						onClick={(e) => {
							e.stopPropagation();
							setExpanded(!expanded());
						}}
						style={{
							background: "transparent",
							border: "none",
							color: "var(--color-text-muted)",
							cursor: "pointer",
							padding: "0",
							display: "flex",
							"align-items": "center",
							width: "12px",
						}}
						aria-label={expanded() ? "Collapse" : "Expand"}
					>
						<svg
							width="12"
							height="12"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							style={{
								transform: expanded() ? "rotate(90deg)" : "rotate(0deg)",
								transition: "transform 0.15s ease",
							}}
						>
							<polyline points="9 18 15 12 9 6" />
						</svg>
					</button>
				</Show>
				<Show when={!hasChildren()}>
					<span style={{ width: "12px" }} />
				</Show>

				<CallIcon type={props.call.type} hasError={hasError()} />

				<span
					class="mono"
					style={{
						"font-size": "12px",
						color: hasError() ? "var(--color-error)" : "var(--color-text)",
						flex: "1",
						"white-space": "nowrap",
						overflow: "hidden",
						"text-overflow": "ellipsis",
					}}
				>
					{props.call.function || props.call.type}
				</span>

				<span
					class="mono"
					style={{
						"font-size": "11px",
						color: "var(--color-text-muted)",
					}}
				>
					{formatAddress(props.call.to)}
				</span>

				<Show when={props.showGas && props.call.gasUsed !== undefined}>
					<span
						style={{
							"font-size": "11px",
							color: "var(--color-text-muted)",
							"min-width": "50px",
							"text-align": "right",
						}}
					>
						{formatGas(props.call.gasUsed)} gas
					</span>
				</Show>

				<Show when={hasError()}>
					<span
						style={{
							"font-size": "10px",
							background: "var(--color-error)",
							color: "#fff",
							padding: "2px 6px",
							"border-radius": "3px",
							"font-weight": "500",
						}}
					>
						REVERT
					</span>
				</Show>
			</div>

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
		<div
			class="trace-tree"
			style={{
				"font-family": "var(--font-mono)",
				"font-size": "12px",
				"overflow-x": "auto",
			}}
		>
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
				<div
					style={{
						padding: "16px",
						color: "var(--color-text-muted)",
						"text-align": "center",
					}}
				>
					No calls in trace
				</div>
			</Show>
		</div>
	);
}
