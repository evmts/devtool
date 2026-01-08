import { createSignal, Show } from "solid-js";
import TraceTree, { type TraceCall, getCallId } from "../TraceTree";

interface TxTraceProps {
	calls: TraceCall[];
	onSelectCall?: (call: TraceCall) => void;
	selectedCallId?: string | null;
	selectedCall?: TraceCall | null; // For displaying details panel
}

export default function TxTrace(props: TxTraceProps) {
	const [showGas, setShowGas] = createSignal(true);
	const [showStorage, setShowStorage] = createSignal(false);
	const [showLogs, setShowLogs] = createSignal(false);
	const [searchQuery, setSearchQuery] = createSignal("");
	const [filterMode, setFilterMode] = createSignal<"all" | "calls">("calls");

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

		return props.calls
			.map(filterCall)
			.filter((c): c is TraceCall => c !== null);
	};

	return (
		<div class="tx-trace">
			<div
				class="trace-toolbar"
				style={{
					display: "flex",
					"align-items": "center",
					gap: "12px",
					padding: "12px 16px",
					"border-bottom": "1px solid var(--color-border)",
					"flex-wrap": "wrap",
				}}
			>
				<div
					style={{
						display: "flex",
						background: "var(--color-bg)",
						"border-radius": "6px",
						padding: "2px",
					}}
				>
					<button
						type="button"
						onClick={() => setFilterMode("calls")}
						style={{
							background: filterMode() === "calls" ? "var(--color-bg-panel)" : "transparent",
							border: "none",
							"border-radius": "4px",
							padding: "6px 12px",
							"font-size": "12px",
							color: filterMode() === "calls" ? "var(--color-text)" : "var(--color-text-muted)",
							cursor: "pointer",
						}}
					>
						Calls Only
					</button>
					<button
						type="button"
						onClick={() => setFilterMode("all")}
						style={{
							background: filterMode() === "all" ? "var(--color-bg-panel)" : "transparent",
							border: "none",
							"border-radius": "4px",
							padding: "6px 12px",
							"font-size": "12px",
							color: filterMode() === "all" ? "var(--color-text)" : "var(--color-text-muted)",
							cursor: "pointer",
						}}
					>
						Full Trace
					</button>
				</div>

				<div style={{ display: "flex", "align-items": "center", gap: "8px" }}>
					<label
						style={{
							display: "flex",
							"align-items": "center",
							gap: "4px",
							"font-size": "12px",
							color: "var(--color-text-muted)",
							cursor: "pointer",
						}}
					>
						<input
							type="checkbox"
							checked={showGas()}
							onChange={(e) => setShowGas(e.currentTarget.checked)}
							style={{ cursor: "pointer" }}
						/>
						Gas
					</label>
					<label
						style={{
							display: "flex",
							"align-items": "center",
							gap: "4px",
							"font-size": "12px",
							color: "var(--color-text-muted)",
							cursor: "pointer",
						}}
					>
						<input
							type="checkbox"
							checked={showStorage()}
							onChange={(e) => setShowStorage(e.currentTarget.checked)}
							style={{ cursor: "pointer" }}
						/>
						Storage
					</label>
					<label
						style={{
							display: "flex",
							"align-items": "center",
							gap: "4px",
							"font-size": "12px",
							color: "var(--color-text-muted)",
							cursor: "pointer",
						}}
					>
						<input
							type="checkbox"
							checked={showLogs()}
							onChange={(e) => setShowLogs(e.currentTarget.checked)}
							style={{ cursor: "pointer" }}
						/>
						Logs
					</label>
				</div>

				<div style={{ flex: "1", "min-width": "150px", "max-width": "300px" }}>
					<input
						type="text"
						placeholder="Search trace..."
						value={searchQuery()}
						onInput={(e) => setSearchQuery(e.currentTarget.value)}
						style={{
							width: "100%",
							padding: "6px 10px",
							background: "var(--color-bg)",
							border: "1px solid var(--color-border)",
							"border-radius": "4px",
							color: "var(--color-text)",
							"font-size": "12px",
							outline: "none",
						}}
					/>
				</div>

				<Show when={props.calls.some(c => hasRevert(c))}>
					<button
						type="button"
						onClick={() => {
							const revertCall = findFirstRevert(props.calls);
							if (revertCall) props.onSelectCall?.(revertCall);
						}}
						style={{
							background: "rgba(239, 68, 68, 0.1)",
							border: "1px solid var(--color-error)",
							"border-radius": "4px",
							padding: "6px 12px",
							"font-size": "12px",
							color: "var(--color-error)",
							cursor: "pointer",
							display: "flex",
							"align-items": "center",
							gap: "4px",
						}}
					>
						<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
							<circle cx="12" cy="12" r="10" />
							<line x1="12" y1="8" x2="12" y2="12" />
							<line x1="12" y1="16" x2="12.01" y2="16" />
						</svg>
						Jump to Revert
					</button>
				</Show>
			</div>

			<div
				class="trace-content"
				style={{
					"max-height": "500px",
					overflow: "auto",
				}}
			>
				<TraceTree
					calls={filteredCalls()}
					onSelectCall={props.onSelectCall}
					selectedCallId={props.selectedCallId}
					showGas={showGas()}
				/>
			</div>

			<Show when={props.selectedCall}>
				<div
					class="call-details"
					style={{
						"border-top": "1px solid var(--color-border)",
						padding: "16px",
						background: "var(--color-bg-panel)",
					}}
				>
					<h4 style={{ "font-size": "12px", "font-weight": "600", "margin-bottom": "12px" }}>Call Details</h4>
					<div
						style={{
							display: "grid",
							"grid-template-columns": "repeat(auto-fit, minmax(150px, 1fr))",
							gap: "12px",
							"font-size": "12px",
						}}
					>
						<div>
							<div style={{ color: "var(--color-text-muted)", "margin-bottom": "2px" }}>Type</div>
							<div class="mono">{props.selectedCall?.type}</div>
						</div>
						<div>
							<div style={{ color: "var(--color-text-muted)", "margin-bottom": "2px" }}>From</div>
							<div class="mono" style={{ "word-break": "break-all" }}>{props.selectedCall?.from}</div>
						</div>
						<div>
							<div style={{ color: "var(--color-text-muted)", "margin-bottom": "2px" }}>To</div>
							<div class="mono" style={{ "word-break": "break-all" }}>{props.selectedCall?.to}</div>
						</div>
						<Show when={props.selectedCall?.function}>
							<div>
								<div style={{ color: "var(--color-text-muted)", "margin-bottom": "2px" }}>Function</div>
								<div class="mono">{props.selectedCall?.function}</div>
							</div>
						</Show>
						<Show when={props.selectedCall?.value}>
							<div>
								<div style={{ color: "var(--color-text-muted)", "margin-bottom": "2px" }}>Value</div>
								<div class="mono">{props.selectedCall?.value}</div>
							</div>
						</Show>
						<Show when={props.selectedCall?.gasUsed !== undefined}>
							<div>
								<div style={{ color: "var(--color-text-muted)", "margin-bottom": "2px" }}>Gas Used</div>
								<div class="mono">{props.selectedCall?.gasUsed?.toLocaleString()}</div>
							</div>
						</Show>
						<Show when={props.selectedCall?.error}>
							<div style={{ "grid-column": "1 / -1" }}>
								<div style={{ color: "var(--color-error)", "margin-bottom": "2px" }}>Error</div>
								<div class="mono" style={{ color: "var(--color-error)" }}>{props.selectedCall?.error}</div>
							</div>
						</Show>
						<Show when={props.selectedCall?.revertReason}>
							<div style={{ "grid-column": "1 / -1" }}>
								<div style={{ color: "var(--color-error)", "margin-bottom": "2px" }}>Revert Reason</div>
								<div class="mono" style={{ color: "var(--color-error)" }}>{props.selectedCall?.revertReason}</div>
							</div>
						</Show>
					</div>

					<Show when={props.selectedCall?.input}>
						<div style={{ "margin-top": "12px" }}>
							<div style={{ color: "var(--color-text-muted)", "margin-bottom": "4px", "font-size": "12px" }}>Input</div>
							<div
								class="mono"
								style={{
									background: "var(--color-bg)",
									padding: "8px",
									"border-radius": "4px",
									"font-size": "10px",
									"word-break": "break-all",
									"max-height": "80px",
									overflow: "auto",
								}}
							>
								{props.selectedCall?.input}
							</div>
						</div>
					</Show>

					<Show when={props.selectedCall?.output}>
						<div style={{ "margin-top": "12px" }}>
							<div style={{ color: "var(--color-text-muted)", "margin-bottom": "4px", "font-size": "12px" }}>Output</div>
							<div
								class="mono"
								style={{
									background: "var(--color-bg)",
									padding: "8px",
									"border-radius": "4px",
									"font-size": "10px",
									"word-break": "break-all",
									"max-height": "80px",
									overflow: "auto",
								}}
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
