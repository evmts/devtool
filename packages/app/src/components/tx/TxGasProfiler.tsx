import { For, Show, createMemo, createSignal } from 'solid-js';
import type { TraceCall } from '../TraceTree';
import type { TxContractItem } from './TxContracts';

export interface GasProfileEntry {
	address: string;
	name?: string;
	gasUsed: number;
	callCount: number;
}

interface TxGasProfilerProps {
	calls: TraceCall[];
	contracts?: TxContractItem[];
}

function shortAddress(address: string): string {
	return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export default function TxGasProfiler(props: TxGasProfilerProps) {
	const [searchQuery, setSearchQuery] = createSignal('');

	const contractNameMap = createMemo(() => {
		const map = new Map<string, string | undefined>();
		for (const contract of props.contracts ?? []) {
			map.set(contract.address.toLowerCase(), contract.name);
		}
		return map;
	});

	const gasProfile = createMemo(() => {
		const totals = new Map<string, GasProfileEntry>();

		const addEntry = (address: string, gasUsed: number) => {
			const key = address.toLowerCase();
			const existing = totals.get(key);
			const name = contractNameMap().get(key);
			if (existing) {
				existing.gasUsed += gasUsed;
				existing.callCount += 1;
			} else {
				totals.set(key, {
					address,
					name,
					gasUsed,
					callCount: 1,
				});
			}
		};

		const walk = (call: TraceCall): number => {
			const childTotal = call.children.reduce((sum, child) => sum + walk(child), 0);
			const gasUsed = call.gasUsed ?? 0;
			const exclusive = Math.max(gasUsed - childTotal, 0);
			const target = call.to || '';
			if (target) {
				addEntry(target, exclusive);
			}
			return gasUsed;
		};

		for (const call of props.calls) {
			walk(call);
		}

		return Array.from(totals.values()).sort((a, b) => b.gasUsed - a.gasUsed);
	});

	const filtered = createMemo(() => {
		const query = searchQuery().toLowerCase();
		if (!query) return gasProfile();
		return gasProfile().filter(
			(entry) =>
				entry.address.toLowerCase().includes(query) ||
				(entry.name?.toLowerCase()?.includes(query) ?? false)
		);
	});

	const totalGas = createMemo(() => gasProfile().reduce((sum, entry) => sum + entry.gasUsed, 0));

	return (
		<div class="tx-gas-profiler">
			<div
				class="gas-toolbar"
				style={{
					display: 'flex',
					'align-items': 'center',
					gap: '12px',
					padding: '12px 16px',
					'border-bottom': '1px solid var(--color-border)',
					'flex-wrap': 'wrap',
				}}
			>
				<input
					type="text"
					placeholder="Search contracts..."
					value={searchQuery()}
					onInput={(e) => setSearchQuery(e.currentTarget.value)}
					style={{
						padding: '6px 10px',
						background: 'var(--color-bg)',
						border: '1px solid var(--color-border)',
						'border-radius': '4px',
						color: 'var(--color-text)',
						'font-size': '12px',
						outline: 'none',
						'min-width': '180px',
					}}
				/>

				<span style={{ 'font-size': '12px', color: 'var(--color-text-muted)' }}>
					{gasProfile().length} contract{gasProfile().length === 1 ? '' : 's'} profiled
				</span>
			</div>

			<div
				class="gas-list"
				style={{
					padding: '16px',
					display: 'flex',
					'flex-direction': 'column',
					gap: '8px',
					'max-height': '500px',
					overflow: 'auto',
				}}
			>
				<Show
					when={filtered().length > 0}
					fallback={
						<div
							style={{
								padding: '32px',
								'text-align': 'center',
								color: 'var(--color-text-muted)',
							}}
						>
							{gasProfile().length === 0 ? 'No gas profile data' : 'No matching contracts'}
						</div>
					}
				>
					<For each={filtered()}>
						{(entry) => {
							const percent = totalGas() > 0 ? (entry.gasUsed / totalGas()) * 100 : 0;
							return (
								<div
									class="gas-item"
									style={{
										display: 'flex',
										'flex-direction': 'column',
										gap: '6px',
										padding: '12px 14px',
										background: 'var(--color-bg-panel)',
										border: '1px solid var(--color-border)',
										'border-radius': '6px',
									}}
								>
									<div
										style={{
											display: 'flex',
											'align-items': 'center',
											'justify-content': 'space-between',
										}}
									>
										<div style={{ display: 'flex', 'flex-direction': 'column', gap: '4px' }}>
											<span style={{ 'font-size': '13px', 'font-weight': '500' }}>
												{entry.name || 'Unknown Contract'}
											</span>
											<span
												class="font-mono"
												style={{ 'font-size': '12px', color: 'var(--color-text-muted)' }}
											>
												{shortAddress(entry.address)}
											</span>
										</div>
										<div class="font-mono" style={{ 'font-size': '13px' }}>
											{entry.gasUsed.toLocaleString()} gas
										</div>
									</div>

									<div
										style={{
											height: '6px',
											background: 'var(--color-border)',
											'border-radius': '999px',
											overflow: 'hidden',
										}}
									>
										<div
											style={{
												width: `${Math.min(percent, 100).toFixed(2)}%`,
												height: '100%',
												background: 'var(--color-primary)',
											}}
										/>
									</div>

									<div
										style={{
											display: 'flex',
											'justify-content': 'space-between',
											'font-size': '11px',
											color: 'var(--color-text-muted)',
										}}
									>
										<span>{percent.toFixed(2)}% of traced gas</span>
										<span>
											{entry.callCount} call{entry.callCount === 1 ? '' : 's'}
										</span>
									</div>
								</div>
							);
						}}
					</For>
				</Show>
			</div>
		</div>
	);
}
