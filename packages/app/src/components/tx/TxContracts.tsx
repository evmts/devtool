import { For, Show, createSignal } from 'solid-js';

export interface TxContractItem {
	address: string;
	name?: string;
	verified?: boolean;
}

interface TxContractsProps {
	contracts: TxContractItem[];
}

function shortAddress(address: string): string {
	return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export default function TxContracts(props: TxContractsProps) {
	const [searchQuery, setSearchQuery] = createSignal('');

	const filtered = () => {
		const query = searchQuery().toLowerCase();
		if (!query) return props.contracts;

		return props.contracts.filter(
			(contract) =>
				contract.address.toLowerCase().includes(query) ||
				(contract.name?.toLowerCase()?.includes(query) ?? false)
		);
	};

	return (
		<div class="tx-contracts">
			<div
				class="contracts-toolbar"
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
					{props.contracts.length} contract{props.contracts.length === 1 ? '' : 's'}
				</span>
			</div>

			<div
				class="contracts-list"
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
							{props.contracts.length === 0 ? 'No contracts involved' : 'No matching contracts'}
						</div>
					}
				>
					<For each={filtered()}>
						{(contract) => (
							<a
								href={`/app/contract/${contract.address}`}
								class="contract-item"
								style={{
									display: 'flex',
									'align-items': 'center',
									'justify-content': 'space-between',
									gap: '12px',
									padding: '12px 14px',
									background: 'var(--color-bg-panel)',
									border: '1px solid var(--color-border)',
									'border-radius': '6px',
									color: 'var(--color-text)',
									'text-decoration': 'none',
								}}
							>
								<div style={{ display: 'flex', 'flex-direction': 'column', gap: '4px' }}>
									<span style={{ 'font-size': '13px', 'font-weight': '500' }}>
										{contract.name || 'Unknown Contract'}
									</span>
									<span
										class="font-mono"
										style={{ 'font-size': '12px', color: 'var(--color-text-muted)' }}
									>
										{shortAddress(contract.address)}
									</span>
								</div>

								<Show when={contract.verified !== undefined}>
									<span
										class="badge"
										classList={{
											'badge-success': contract.verified,
											'badge-warning': contract.verified === false,
										}}
									>
										{contract.verified ? 'Verified' : 'Unverified'}
									</span>
								</Show>
							</a>
						)}
					</For>
				</Show>
			</div>
		</div>
	);
}
