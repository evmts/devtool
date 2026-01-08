import { Show } from "solid-js";

export interface TxHeaderData {
	hash: string;
	status: "success" | "reverted" | "pending";
	blockNumber?: number;
	timestamp?: number;
	gasUsed?: bigint;
	gasLimit?: bigint;
	effectiveGasPrice?: bigint;
	revertReason?: string;
}

interface TxHeaderProps {
	tx: TxHeaderData;
	onOpenDebugger?: () => void;
}

function StatusPill(props: { status: TxHeaderData["status"] }) {
	const colors: Record<string, { bg: string; text: string }> = {
		success: { bg: "rgba(34, 197, 94, 0.15)", text: "var(--color-success)" },
		reverted: { bg: "rgba(239, 68, 68, 0.15)", text: "var(--color-error)" },
		pending: { bg: "rgba(245, 158, 11, 0.15)", text: "var(--color-warning)" },
	};
	const labels: Record<string, string> = {
		success: "Success",
		reverted: "Reverted",
		pending: "Pending",
	};

	return (
		<span
			style={{
				padding: "4px 10px",
				"border-radius": "4px",
				background: colors[props.status].bg,
				color: colors[props.status].text,
				"font-size": "12px",
				"font-weight": "600",
			}}
		>
			{labels[props.status]}
		</span>
	);
}

function CopyButton(props: { text: string; label: string }) {
	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(props.text);
		} catch {
			// Fallback silently
		}
	};

	return (
		<button
			type="button"
			onClick={handleCopy}
			style={{
				background: "transparent",
				border: "none",
				color: "var(--color-text-muted)",
				cursor: "pointer",
				padding: "4px",
				display: "flex",
				"align-items": "center",
			}}
			title={props.label}
			aria-label={props.label}
		>
			<svg
				width="14"
				height="14"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
			>
				<rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
				<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
			</svg>
		</button>
	);
}

function formatTimeAgo(timestamp: number): string {
	const now = Date.now();
	const diff = now - timestamp * 1000;
	const seconds = Math.floor(diff / 1000);
	if (seconds < 60) return `${seconds}s ago`;
	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) return `${minutes}m ago`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}h ago`;
	const days = Math.floor(hours / 24);
	return `${days}d ago`;
}

function formatGas(gas: bigint | undefined): string {
	if (!gas) return "-";
	const num = Number(gas);
	if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
	if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
	return num.toLocaleString();
}

function formatEth(wei: bigint | undefined): string {
	if (!wei) return "-";
	const eth = Number(wei) / 1e18;
	if (eth < 0.0001) return `${(Number(wei) / 1e9).toFixed(4)} Gwei`;
	return `${eth.toFixed(6)} ETH`;
}

export default function TxHeader(props: TxHeaderProps) {
	const fee = () => {
		if (props.tx.gasUsed && props.tx.effectiveGasPrice) {
			return props.tx.gasUsed * props.tx.effectiveGasPrice;
		}
		return undefined;
	};

	return (
		<div
			class="tx-header"
			style={{
				background: "var(--color-bg-elevated)",
				border: "1px solid var(--color-border)",
				"border-radius": "8px",
				padding: "16px",
				"margin-bottom": "16px",
			}}
		>
			<div
				style={{
					display: "flex",
					"align-items": "flex-start",
					"justify-content": "space-between",
					"flex-wrap": "wrap",
					gap: "16px",
				}}
			>
				<div style={{ flex: "1", "min-width": "300px" }}>
					<div style={{ display: "flex", "align-items": "center", gap: "12px", "margin-bottom": "8px" }}>
						<StatusPill status={props.tx.status} />
						<h1
							class="mono"
							style={{
								"font-size": "14px",
								"font-weight": "500",
								display: "flex",
								"align-items": "center",
								gap: "8px",
							}}
						>
							<span style={{ color: "var(--color-text-muted)" }}>Tx:</span>
							<span>{props.tx.hash.slice(0, 10)}...{props.tx.hash.slice(-8)}</span>
							<CopyButton text={props.tx.hash} label="Copy transaction hash" />
						</h1>
					</div>

					<Show when={props.tx.revertReason}>
						<div
							style={{
								background: "rgba(239, 68, 68, 0.1)",
								border: "1px solid var(--color-error)",
								"border-radius": "4px",
								padding: "8px 12px",
								"margin-top": "8px",
								"font-size": "12px",
							}}
						>
							<span style={{ color: "var(--color-error)", "font-weight": "500" }}>Revert Reason: </span>
							<span class="mono" style={{ color: "var(--color-text)" }}>{props.tx.revertReason}</span>
						</div>
					</Show>
				</div>

				<div style={{ display: "flex", gap: "8px" }}>
					<button
						type="button"
						onClick={props.onOpenDebugger}
						style={{
							background: "var(--color-primary)",
							border: "none",
							"border-radius": "6px",
							padding: "8px 16px",
							color: "#fff",
							"font-size": "13px",
							"font-weight": "500",
							cursor: "pointer",
							display: "flex",
							"align-items": "center",
							gap: "6px",
						}}
					>
						<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
							<path d="M12 20v-6M6 20V10M18 20V4" />
						</svg>
						Debug
					</button>
				</div>
			</div>

			<div
				style={{
					display: "grid",
					"grid-template-columns": "repeat(auto-fit, minmax(120px, 1fr))",
					gap: "16px",
					"margin-top": "16px",
					"padding-top": "16px",
					"border-top": "1px solid var(--color-border)",
				}}
			>
				<div>
					<div style={{ "font-size": "11px", color: "var(--color-text-muted)", "margin-bottom": "4px" }}>Block</div>
					<div class="mono" style={{ "font-size": "13px" }}>
						<Show when={props.tx.blockNumber} fallback="-">
							<a href={`/app/block/${props.tx.blockNumber}`} style={{ color: "var(--color-primary)" }}>
								{props.tx.blockNumber?.toLocaleString()}
							</a>
						</Show>
					</div>
				</div>

				<div>
					<div style={{ "font-size": "11px", color: "var(--color-text-muted)", "margin-bottom": "4px" }}>Age</div>
					<div style={{ "font-size": "13px" }}>
						<Show when={props.tx.timestamp} fallback="-">
							{formatTimeAgo(props.tx.timestamp!)}
						</Show>
					</div>
				</div>

				<div>
					<div style={{ "font-size": "11px", color: "var(--color-text-muted)", "margin-bottom": "4px" }}>Gas Used</div>
					<div class="mono" style={{ "font-size": "13px" }}>
						{formatGas(props.tx.gasUsed)}
						<Show when={props.tx.gasLimit}>
							<span style={{ color: "var(--color-text-muted)" }}> / {formatGas(props.tx.gasLimit)}</span>
						</Show>
					</div>
				</div>

				<div>
					<div style={{ "font-size": "11px", color: "var(--color-text-muted)", "margin-bottom": "4px" }}>Fee</div>
					<div class="mono" style={{ "font-size": "13px" }}>{formatEth(fee())}</div>
				</div>
			</div>
		</div>
	);
}
