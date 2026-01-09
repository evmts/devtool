import { Show } from 'solid-js';

export interface TxHeaderData {
	hash: string;
	status: 'success' | 'reverted' | 'pending';
	blockNumber?: number;
	timestamp?: number;
	gasUsed?: bigint;
	gasLimit?: bigint;
	effectiveGasPrice?: bigint;
	revertReason?: string;
	isSimulation?: boolean;
}

interface TxHeaderProps {
	tx: TxHeaderData;
	onOpenDebugger?: () => void;
	onSimulate?: () => void;
}

function StatusPill(props: { status: TxHeaderData['status'] }) {
	const labels: Record<string, string> = {
		success: 'Success',
		reverted: 'Reverted',
		pending: 'Pending',
	};

	return <span class={`status-pill status-pill-${props.status}`}>{labels[props.status]}</span>;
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
			class="copy-btn"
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
				<title>{props.label}</title>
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
	if (!gas) return '-';
	const num = Number(gas);
	if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
	if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
	return num.toLocaleString();
}

function formatEth(wei: bigint | undefined): string {
	if (!wei) return '-';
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
		<div class="card tx-header">
			<div class="tx-header-main">
				<div style={{ flex: '1', 'min-width': '300px' }}>
					<div class="tx-header-info">
						<StatusPill status={props.tx.status} />
						<h1 class="font-mono" style={{ 'font-size': '14px', 'font-weight': '500' }}>
							<div class="tx-header-hash">
								<span class="text-muted">{props.tx.isSimulation ? 'Sim:' : 'Tx:'}</span>
								<span>
									{props.tx.hash.slice(0, 10)}...{props.tx.hash.slice(-8)}
								</span>
								<CopyButton text={props.tx.hash} label="Copy transaction hash" />
								<Show when={props.tx.isSimulation}>
									<span class="badge badge-primary">Simulated</span>
								</Show>
							</div>
						</h1>
					</div>

					<Show when={props.tx.revertReason}>
						<div class="tx-revert-reason">
							<span style={{ color: 'var(--color-error)', 'font-weight': '500' }}>
								Revert Reason:{' '}
							</span>
							<span class="font-mono">{props.tx.revertReason}</span>
						</div>
					</Show>
				</div>

				<div class="tx-header-actions">
					<Show when={props.onSimulate}>
						<button type="button" onClick={props.onSimulate} class="btn">
							<svg
								width="16"
								height="16"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
							>
								<title>Simulate transaction</title>
								<polygon points="5 3 19 12 5 21 5 3" />
							</svg>
							Simulate
						</button>
					</Show>
					<button type="button" onClick={props.onOpenDebugger} class="btn primary">
						<svg
							width="16"
							height="16"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
						>
							<title>Debug transaction</title>
							<path d="M12 20v-6M6 20V10M18 20V4" />
						</svg>
						Debug
					</button>
				</div>
			</div>

			<div class="tx-stats-grid">
				<div class="tx-stat-item">
					<div class="label">Block</div>
					<div class="value font-mono">
						<Show when={props.tx.blockNumber} fallback="-">
							<a href={`/app/block/${props.tx.blockNumber}`} class="link">
								{props.tx.blockNumber?.toLocaleString()}
							</a>
						</Show>
					</div>
				</div>

				<div class="tx-stat-item">
					<div class="label">Age</div>
					<div class="value font-sans">
						<Show when={props.tx.timestamp} keyed>
							{(ts) => formatTimeAgo(ts)}
						</Show>
						<Show when={!props.tx.timestamp}>-</Show>
					</div>
				</div>

				<div class="tx-stat-item">
					<div class="label">Gas Used</div>
					<div class="value font-mono">
						{formatGas(props.tx.gasUsed)}
						<Show when={props.tx.gasLimit}>
							<span class="text-muted"> / {formatGas(props.tx.gasLimit)}</span>
						</Show>
					</div>
				</div>

				<div class="tx-stat-item">
					<div class="label">Fee</div>
					<div class="value font-mono">{formatEth(fee())}</div>
				</div>
			</div>
		</div>
	);
}
