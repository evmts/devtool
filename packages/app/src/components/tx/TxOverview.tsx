import type { JSX } from 'solid-js';
import { For, Show } from 'solid-js';
import TraceTree, { type TraceCall } from '../TraceTree';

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
		<a href={`/app/address/${props.address}`} class="address-chip font-mono" title={props.address}>
			<Show when={props.label}>
				<span class="label">{props.label}</span>
			</Show>
			{props.address.slice(0, 6)}...{props.address.slice(-4)}
			<button type="button" onClick={handleCopy} class="copy-btn" aria-label="Copy address">
				<svg
					width="12"
					height="12"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					role="img"
					aria-hidden="true"
				>
					<rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
					<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
				</svg>
			</button>
		</a>
	);
}

function formatEth(wei: bigint): string {
	const eth = Number(wei) / 1e18;
	if (eth === 0) return '0 ETH';
	if (eth < 0.0001) return `${(Number(wei) / 1e9).toFixed(4)} Gwei`;
	return `${eth.toFixed(6)} ETH`;
}

function Section(props: { title: string; children: JSX.Element }) {
	return (
		<div class="data-section">
			<h3 class="data-section-title">{props.title}</h3>
			{props.children}
		</div>
	);
}

export default function TxOverview(props: TxOverviewProps) {
	return (
		<div class="card" style={{ padding: 0 }}>
			<Section title="Transaction Details">
				<div class="data-grid">
					<div class="data-item">
						<div class="label">From</div>
						<AddressChip address={props.data.from} />
					</div>
					<div class="data-item">
						<div class="label">To</div>
						<Show
							when={props.data.to}
							fallback={
								<span class="text-muted font-sans" style={{ 'font-size': '13px' }}>
									Contract Creation
								</span>
							}
						>
							{(to) => <AddressChip address={to()} />}
						</Show>
					</div>
					<div class="data-item">
						<div class="label">Value</div>
						<div class="value font-mono">{formatEth(props.data.value)}</div>
					</div>
					<div class="data-item">
						<div class="label">Nonce</div>
						<div class="value font-mono">{props.data.nonce}</div>
					</div>
				</div>
			</Section>

			<Show when={props.data.methodName || props.data.methodId}>
				<Section title="Method">
					<div class="d-flex align-items-center" style={{ gap: '8px' }}>
						<span class="badge font-mono" style={{ 'background-color': 'var(--color-bg-panel)' }}>
							{props.data.methodId}
						</span>
						<Show when={props.data.methodName}>
							<span style={{ 'font-size': '14px', 'font-weight': '500' }}>
								{props.data.methodName}
							</span>
						</Show>
					</div>

					<Show when={props.data.decodedInput && props.data.decodedInput.length > 0}>
						<div class="table-wrapper" style={{ 'margin-top': '12px' }}>
							<table class="table" style={{ 'font-size': '13px' }}>
								<thead>
									<tr>
										<th>Name</th>
										<th>Type</th>
										<th>Value</th>
									</tr>
								</thead>
								<tbody>
									<For each={props.data.decodedInput}>
										{(param) => (
											<tr>
												<td>{param.name}</td>
												<td class="font-mono text-muted">{param.type}</td>
												<td class="font-mono" style={{ 'word-break': 'break-all' }}>
													{param.value}
												</td>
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
					<div class="d-flex" style={{ 'flex-direction': 'column', gap: '8px' }}>
						<For each={props.data.transfers}>
							{(transfer) => (
								<div
									class="d-flex align-items-center"
									style={{
										gap: '8px',
										background: 'var(--color-bg-panel)',
										padding: '8px 12px',
										'border-radius': 'var(--border-radius)',
										'flex-wrap': 'wrap',
									}}
								>
									<AddressChip address={transfer.from} />
									<svg
										width="16"
										height="16"
										viewBox="0 0 24 24"
										fill="none"
										stroke="var(--color-text-muted)"
										stroke-width="2"
										role="img"
										aria-label="Transfer arrow"
									>
										<path d="M5 12h14M12 5l7 7-7 7" />
									</svg>
									<AddressChip address={transfer.to} />
									<span
										class="font-mono"
										style={{ 'margin-left': 'auto', 'font-size': '14px', 'font-weight': '500' }}
									>
										{transfer.value}
										<Show when={transfer.symbol}>
											<span class="text-muted"> {transfer.symbol}</span>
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
					<div class="d-flex" style={{ gap: '8px', 'flex-wrap': 'wrap' }}>
						<For each={props.data.contractsInvolved}>
							{(contract) => <AddressChip address={contract.address} label={contract.name} />}
						</For>
					</div>
				</Section>
			</Show>

			<Show
				when={props.callTrace && props.callTrace.length > 0 ? props.callTrace : undefined}
				keyed
			>
				{(callTrace) => (
					<Section title="Call Trace (Quick View)">
						<div
							style={{
								'max-height': '300px',
								overflow: 'auto',
								'border-radius': 'var(--border-radius)',
								border: '1px solid var(--color-border)',
							}}
						>
							<TraceTree calls={callTrace} onSelectCall={props.onSelectCall} showGas />
						</div>
					</Section>
				)}
			</Show>

			<Show when={props.data.input && props.data.input.length > 2}>
				<Section title="Input Data">
					<div class="input-data-view font-mono">{props.data.input}</div>
				</Section>
			</Show>
		</div>
	);
}
