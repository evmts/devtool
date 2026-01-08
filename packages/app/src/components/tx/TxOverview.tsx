import { Show, For } from "solid-js";
import TraceTree, { type TraceCall } from "../TraceTree";

export interface TxOverviewData {
	from: string;
	to: string | null;
	value: bigint;
	input: string;
	nonce: number;
	methodId?: string;
	methodName?: string;
	decodedInput?: { name: string; type: string; value: string }[];
	contractsInvolved?: { address: string; name?: string }[];
	transfers?: { from: string; to: string; token?: string; value: string; symbol?: string }[];
}

interface TxOverviewProps {
	data: TxOverviewData;
	callTrace?: TraceCall[];
	onSelectCall?: (call: TraceCall) => void;
}

function AddressChip(props: { address: string; label?: string }) {
	const handleCopy = async (e: Event) => {
		e.preventDefault();
		try {
			await navigator.clipboard.writeText(props.address);
		} catch {
			// Fallback silently
		}
	};

	return (
		<a
			href={`/app/address/${props.address}`}
			class="mono"
			style={{
				display: "inline-flex",
				"align-items": "center",
				gap: "6px",
				background: "var(--color-bg-panel)",
				padding: "4px 8px",
				"border-radius": "4px",
				"font-size": "12px",
				color: "var(--color-primary)",
				"text-decoration": "none",
			}}
			title={props.address}
		>
			<Show when={props.label}>
				<span style={{ color: "var(--color-text-muted)", "font-family": "var(--font-sans)" }}>{props.label}</span>
			</Show>
			{props.address.slice(0, 6)}...{props.address.slice(-4)}
			<button
				type="button"
				onClick={handleCopy}
				style={{
					background: "transparent",
					border: "none",
					color: "var(--color-text-muted)",
					cursor: "pointer",
					padding: "0",
					display: "flex",
				}}
				aria-label="Copy address"
			>
				<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
					<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
				</svg>
			</button>
		</a>
	);
}

function formatEth(wei: bigint): string {
	const eth = Number(wei) / 1e18;
	if (eth === 0) return "0 ETH";
	if (eth < 0.0001) return `${(Number(wei) / 1e9).toFixed(4)} Gwei`;
	return `${eth.toFixed(6)} ETH`;
}

function Section(props: { title: string; children: any }) {
	return (
		<div
			style={{
				padding: "16px",
				"border-bottom": "1px solid var(--color-border)",
			}}
		>
			<h3
				style={{
					"font-size": "12px",
					"font-weight": "600",
					color: "var(--color-text-muted)",
					"margin-bottom": "12px",
					"text-transform": "uppercase",
					"letter-spacing": "0.5px",
				}}
			>
				{props.title}
			</h3>
			{props.children}
		</div>
	);
}

export default function TxOverview(props: TxOverviewProps) {
	return (
		<div class="tx-overview">
			<Section title="Transaction Details">
				<div
					style={{
						display: "grid",
						"grid-template-columns": "repeat(auto-fit, minmax(200px, 1fr))",
						gap: "16px",
					}}
				>
					<div>
						<div style={{ "font-size": "11px", color: "var(--color-text-muted)", "margin-bottom": "4px" }}>From</div>
						<AddressChip address={props.data.from} />
					</div>
					<div>
						<div style={{ "font-size": "11px", color: "var(--color-text-muted)", "margin-bottom": "4px" }}>To</div>
						<Show when={props.data.to} fallback={
							<span style={{ "font-size": "12px", color: "var(--color-text-muted)" }}>Contract Creation</span>
						}>
							<AddressChip address={props.data.to!} />
						</Show>
					</div>
					<div>
						<div style={{ "font-size": "11px", color: "var(--color-text-muted)", "margin-bottom": "4px" }}>Value</div>
						<div class="mono" style={{ "font-size": "13px" }}>{formatEth(props.data.value)}</div>
					</div>
					<div>
						<div style={{ "font-size": "11px", color: "var(--color-text-muted)", "margin-bottom": "4px" }}>Nonce</div>
						<div class="mono" style={{ "font-size": "13px" }}>{props.data.nonce}</div>
					</div>
				</div>
			</Section>

			<Show when={props.data.methodName || props.data.methodId}>
				<Section title="Method">
					<div style={{ display: "flex", "align-items": "center", gap: "8px" }}>
						<span
							class="mono"
							style={{
								background: "var(--color-bg-panel)",
								padding: "4px 8px",
								"border-radius": "4px",
								"font-size": "12px",
							}}
						>
							{props.data.methodId}
						</span>
						<Show when={props.data.methodName}>
							<span style={{ "font-size": "13px", "font-weight": "500" }}>{props.data.methodName}</span>
						</Show>
					</div>

					<Show when={props.data.decodedInput && props.data.decodedInput.length > 0}>
						<div style={{ "margin-top": "12px" }}>
							<table
								style={{
									width: "100%",
									"border-collapse": "collapse",
									"font-size": "12px",
								}}
							>
								<thead>
									<tr>
										<th style={{ "text-align": "left", padding: "6px 8px", color: "var(--color-text-muted)", "font-weight": "500" }}>Name</th>
										<th style={{ "text-align": "left", padding: "6px 8px", color: "var(--color-text-muted)", "font-weight": "500" }}>Type</th>
										<th style={{ "text-align": "left", padding: "6px 8px", color: "var(--color-text-muted)", "font-weight": "500" }}>Value</th>
									</tr>
								</thead>
								<tbody>
									<For each={props.data.decodedInput}>
										{(param) => (
											<tr style={{ "border-top": "1px solid var(--color-border)" }}>
												<td style={{ padding: "6px 8px" }}>{param.name}</td>
												<td class="mono" style={{ padding: "6px 8px", color: "var(--color-text-muted)" }}>{param.type}</td>
												<td class="mono" style={{ padding: "6px 8px", "word-break": "break-all" }}>{param.value}</td>
											</tr>
										)}
									</For>
								</tbody>
							</table>
						</div>
					</Show>
				</Section>
			</Show>

			<Show when={props.data.transfers && props.data.transfers.length > 0}>
				<Section title="Token Transfers">
					<div style={{ display: "flex", "flex-direction": "column", gap: "8px" }}>
						<For each={props.data.transfers}>
							{(transfer) => (
								<div
									style={{
										display: "flex",
										"align-items": "center",
										gap: "8px",
										background: "var(--color-bg-panel)",
										padding: "8px 12px",
										"border-radius": "6px",
										"flex-wrap": "wrap",
									}}
								>
									<AddressChip address={transfer.from} />
									<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" stroke-width="2">
										<path d="M5 12h14M12 5l7 7-7 7" />
									</svg>
									<AddressChip address={transfer.to} />
									<span class="mono" style={{ "margin-left": "auto", "font-size": "13px", "font-weight": "500" }}>
										{transfer.value}
										<Show when={transfer.symbol}>
											<span style={{ color: "var(--color-text-muted)" }}> {transfer.symbol}</span>
										</Show>
									</span>
								</div>
							)}
						</For>
					</div>
				</Section>
			</Show>

			<Show when={props.data.contractsInvolved && props.data.contractsInvolved.length > 0}>
				<Section title="Contracts Involved">
					<div style={{ display: "flex", gap: "8px", "flex-wrap": "wrap" }}>
						<For each={props.data.contractsInvolved}>
							{(contract) => (
								<AddressChip address={contract.address} label={contract.name} />
							)}
						</For>
					</div>
				</Section>
			</Show>

			<Show when={props.callTrace && props.callTrace.length > 0}>
				<Section title="Call Trace (Quick View)">
					<div
						style={{
							"max-height": "300px",
							overflow: "auto",
							background: "var(--color-bg)",
							"border-radius": "6px",
							border: "1px solid var(--color-border)",
						}}
					>
						<TraceTree
							calls={props.callTrace!}
							onSelectCall={props.onSelectCall}
							showGas
						/>
					</div>
				</Section>
			</Show>

			<Show when={props.data.input && props.data.input.length > 2}>
				<Section title="Input Data">
					<div
						class="mono"
						style={{
							background: "var(--color-bg)",
							padding: "12px",
							"border-radius": "6px",
							"font-size": "11px",
							"word-break": "break-all",
							"max-height": "150px",
							overflow: "auto",
							color: "var(--color-text-muted)",
						}}
					>
						{props.data.input}
					</div>
				</Section>
			</Show>
		</div>
	);
}
