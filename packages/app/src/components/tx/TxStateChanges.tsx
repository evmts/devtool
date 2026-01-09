import { For, Show, createSignal } from 'solid-js';

export interface StorageChange {
	slot: string;
	variableName?: string;
	oldValue: string;
	newValue: string;
}

export interface AccountStateChange {
	address: string;
	name?: string;
	isContract: boolean;
	balanceBefore?: string;
	balanceAfter?: string;
	nonceBefore?: number;
	nonceAfter?: number;
	storage?: StorageChange[];
	codeChanged?: boolean;
}

interface TxStateChangesProps {
	changes: AccountStateChange[];
}

function AddressChip(props: { address: string; label?: string; isContract?: boolean }) {
	return (
		<a
			href={props.isContract ? `/app/contract/${props.address}` : `/app/address/${props.address}`}
			class="address-chip font-mono"
			title={props.address}
		>
			<Show when={props.isContract}>
				<svg
					width="12"
					height="12"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					aria-label="Contract"
				>
					<title>Contract</title>
					<rect x="4" y="4" width="16" height="16" rx="2" />
					<path d="M9 9h6M9 13h6M9 17h4" />
				</svg>
			</Show>
			<Show when={props.label}>
				<span class="label">{props.label}</span>
			</Show>
			{props.address.slice(0, 6)}...{props.address.slice(-4)}
		</a>
	);
}

function ValueChange(props: {
	before: string | number | undefined;
	after: string | number | undefined;
	type?: 'hex' | 'number' | 'eth';
}) {
	const formatValue = (val: string | number | undefined) => {
		if (val === undefined) return '-';
		if (props.type === 'eth') {
			const wei = BigInt(val.toString());
			const eth = Number(wei) / 1e18;
			return eth < 0.0001 && eth > 0
				? `${(Number(wei) / 1e9).toFixed(4)} Gwei`
				: `${eth.toFixed(6)} ETH`;
		}
		if (props.type === 'number') {
			return typeof val === 'number' ? val.toLocaleString() : val.toString();
		}
		return val.toString();
	};

	const hasChanged = props.before !== props.after;

	return (
		<div class="d-flex align-items-center font-mono" style={{ gap: '8px', 'font-size': '13px' }}>
			<span classList={{ 'text-muted': hasChanged }}>{formatValue(props.before)}</span>
			<Show when={hasChanged}>
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="var(--color-text-muted)"
					stroke-width="2"
					aria-label="Changed to"
				>
					<title>Changed to</title>
					<path d="M5 12h14M12 5l7 7-7 7" />
				</svg>
				<span style={{ color: 'var(--color-success)' }}>{formatValue(props.after)}</span>
			</Show>
		</div>
	);
}

function AccountCard(props: {
	account: AccountStateChange;
	expanded: boolean;
	onToggle: () => void;
}) {
	const hasBalanceChange = props.account.balanceBefore !== props.account.balanceAfter;
	const hasNonceChange = props.account.nonceBefore !== props.account.nonceAfter;
	const hasStorageChanges = props.account.storage && props.account.storage.length > 0;
	const changeCount = () => {
		let count = 0;
		if (hasBalanceChange) count++;
		if (hasNonceChange) count++;
		if (hasStorageChanges) count += props.account.storage?.length ?? 0;
		return count;
	};

	return (
		<div class="state-change-card">
			<button
				type="button"
				class="state-change-header"
				classList={{ expanded: props.expanded }}
				onClick={props.onToggle}
				aria-expanded={props.expanded}
			>
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					class="state-change-expander"
					classList={{ expanded: props.expanded }}
					aria-hidden="true"
				>
					<title>Expand/Collapse</title>
					<polyline points="9 18 15 12 9 6" />
				</svg>

				<AddressChip
					address={props.account.address}
					label={props.account.name}
					isContract={props.account.isContract}
				/>

				<span class="badge" style={{ 'background-color': 'var(--color-bg-panel)' }}>
					{changeCount()} change{changeCount() !== 1 ? 's' : ''}
				</span>

				<Show when={props.account.codeChanged}>
					<span class="badge badge-warning">Code Changed</span>
				</Show>
			</button>

			<Show when={props.expanded}>
				<div class="state-change-details">
					<Show when={hasBalanceChange}>
						<div class="data-item">
							<h4 class="label">BALANCE</h4>
							<ValueChange
								before={props.account.balanceBefore}
								after={props.account.balanceAfter}
								type="eth"
							/>
						</div>
					</Show>

					<Show when={hasNonceChange}>
						<div class="data-item">
							<h4 class="label">NONCE</h4>
							<ValueChange
								before={props.account.nonceBefore}
								after={props.account.nonceAfter}
								type="number"
							/>
						</div>
					</Show>

					<Show when={hasStorageChanges}>
						<div class="data-item">
							<h4 class="label">STORAGE</h4>
							<div class="d-flex" style={{ 'flex-direction': 'column', gap: '8px' }}>
								<For each={props.account.storage}>
									{(change) => (
										<div
											class="storage-entry"
											style={{
												'background-color': 'var(--color-bg-panel)',
												padding: '10px 12px',
												'border-radius': 'var(--border-radius)',
											}}
										>
											<div
												class="d-flex align-items-center"
												style={{ gap: '8px', 'margin-bottom': '8px' }}
											>
												<span class="font-sm text-muted">Slot:</span>
												<span
													class="badge font-mono font-sm"
													style={{ 'background-color': 'var(--color-bg)' }}
												>
													{change.slot.length > 20
														? `${change.slot.slice(0, 10)}...${change.slot.slice(-8)}`
														: change.slot}
												</span>
												<Show when={change.variableName}>
													<span
														class="font-sm"
														style={{ color: 'var(--color-primary)', 'font-weight': '500' }}
													>
														{change.variableName}
													</span>
												</Show>
											</div>
											<div class="d-flex align-items-start" style={{ gap: '8px' }}>
												<div style={{ flex: '1', 'min-width': '0' }}>
													<div class="font-sm text-muted" style={{ 'margin-bottom': '2px' }}>
														Before
													</div>
													<div
														class="font-mono text-muted"
														style={{ 'font-size': '12px', 'word-break': 'break-all' }}
													>
														{change.oldValue}
													</div>
												</div>
												<svg
													width="14"
													height="14"
													viewBox="0 0 24 24"
													fill="none"
													stroke="var(--color-text-muted)"
													stroke-width="2"
													style={{ 'flex-shrink': '0', 'margin-top': '14px' }}
													aria-label="Changed to"
												>
													<title>Changed to</title>
													<path d="M5 12h14M12 5l7 7-7 7" />
												</svg>
												<div style={{ flex: '1', 'min-width': '0' }}>
													<div
														class="font-sm"
														style={{ color: 'var(--color-success)', 'margin-bottom': '2px' }}
													>
														After
													</div>
													<div
														class="font-mono"
														style={{
															'font-size': '12px',
															'word-break': 'break-all',
															color: 'var(--color-success)',
														}}
													>
														{change.newValue}
													</div>
												</div>
											</div>
										</div>
									)}
								</For>
							</div>
						</div>
					</Show>
				</div>
			</Show>
		</div>
	);
}

export default function TxStateChanges(props: TxStateChangesProps) {
	const [searchQuery, setSearchQuery] = createSignal('');
	const [filterType, setFilterType] = createSignal<'all' | 'balance' | 'storage'>('all');
	const [expandedAccounts, setExpandedAccounts] = createSignal<Set<string>>(new Set());

	const filteredChanges = () => {
		let changes = props.changes;

		const query = searchQuery().toLowerCase();
		if (query) {
			changes = changes.filter(
				(c) =>
					c.address.toLowerCase().includes(query) ||
					c.name?.toLowerCase().includes(query) ||
					c.storage?.some(
						(s) =>
							s.slot.toLowerCase().includes(query) || s.variableName?.toLowerCase().includes(query)
					)
			);
		}

		if (filterType() === 'balance') {
			changes = changes.filter((c) => c.balanceBefore !== c.balanceAfter);
		} else if (filterType() === 'storage') {
			changes = changes.filter((c) => c.storage && c.storage.length > 0);
		}

		return changes;
	};

	const toggleAccount = (address: string) => {
		const expanded = new Set(expandedAccounts());
		if (expanded.has(address)) {
			expanded.delete(address);
		} else {
			expanded.add(address);
		}
		setExpandedAccounts(expanded);
	};

	const expandAll = () => {
		setExpandedAccounts(new Set(props.changes.map((c) => c.address)));
	};

	const collapseAll = () => {
		setExpandedAccounts(new Set<string>());
	};

	return (
		<div>
			<div class="state-toolbar">
				<input
					type="text"
					placeholder="Search address or slot..."
					value={searchQuery()}
					onInput={(e) => setSearchQuery(e.currentTarget.value)}
					class="form-input"
					style={{ 'min-width': '220px' }}
				/>

				<div class="view-toggle">
					<For
						each={
							[
								{ id: 'all', label: 'All' },
								{ id: 'balance', label: 'Balance' },
								{ id: 'storage', label: 'Storage' },
							] as const
						}
					>
						{(filter) => (
							<button
								type="button"
								onClick={() => setFilterType(filter.id)}
								class="btn"
								classList={{ active: filterType() === filter.id }}
							>
								{filter.label}
							</button>
						)}
					</For>
				</div>

				<div style={{ 'margin-left': 'auto', display: 'flex', gap: '8px' }}>
					<button type="button" onClick={expandAll} class="btn">
						Expand All
					</button>
					<button type="button" onClick={collapseAll} class="btn">
						Collapse All
					</button>
				</div>
			</div>

			<div
				class="d-flex"
				style={{
					padding: '16px',
					'flex-direction': 'column',
					gap: '8px',
					'max-height': '500px',
					overflow: 'auto',
				}}
			>
				<Show
					when={filteredChanges().length > 0}
					fallback={
						<div class="text-center text-muted" style={{ padding: '32px' }}>
							{props.changes.length === 0 ? 'No state changes' : 'No matching state changes'}
						</div>
					}
				>
					<For each={filteredChanges()}>
						{(account) => (
							<AccountCard
								account={account}
								expanded={expandedAccounts().has(account.address)}
								onToggle={() => toggleAccount(account.address)}
							/>
						)}
					</For>
				</Show>
			</div>
		</div>
	);
}
