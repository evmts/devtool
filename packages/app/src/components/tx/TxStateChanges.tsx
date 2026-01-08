import { createSignal, For, Show } from "solid-js";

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
			<Show when={props.isContract}>
				<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<rect x="4" y="4" width="16" height="16" rx="2" />
					<path d="M9 9h6M9 13h6M9 17h4" />
				</svg>
			</Show>
			<Show when={props.label}>
				<span style={{ "font-family": "var(--font-sans)" }}>{props.label}</span>
			</Show>
			{props.address.slice(0, 6)}...{props.address.slice(-4)}
		</a>
	);
}

function ValueChange(props: { before: string | number | undefined; after: string | number | undefined; type?: "hex" | "number" | "eth" }) {
	const formatValue = (val: string | number | undefined) => {
		if (val === undefined) return "-";
		if (props.type === "eth") {
			const wei = BigInt(val.toString());
			const eth = Number(wei) / 1e18;
			return eth < 0.0001 && eth > 0 ? `${(Number(wei) / 1e9).toFixed(4)} Gwei` : `${eth.toFixed(6)} ETH`;
		}
		if (props.type === "number") {
			return typeof val === "number" ? val.toLocaleString() : val.toString();
		}
		return val.toString();
	};

	const hasChanged = props.before !== props.after;

	return (
		<div
			style={{
				display: "flex",
				"align-items": "center",
				gap: "8px",
				"font-family": "var(--font-mono)",
				"font-size": "12px",
			}}
		>
			<span style={{ color: hasChanged ? "var(--color-text-muted)" : "var(--color-text)" }}>
				{formatValue(props.before)}
			</span>
			<Show when={hasChanged}>
				<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" stroke-width="2">
					<path d="M5 12h14M12 5l7 7-7 7" />
				</svg>
				<span style={{ color: "var(--color-success)" }}>
					{formatValue(props.after)}
				</span>
			</Show>
		</div>
	);
}

function AccountCard(props: { account: AccountStateChange; expanded: boolean; onToggle: () => void }) {
	const hasBalanceChange = props.account.balanceBefore !== props.account.balanceAfter;
	const hasNonceChange = props.account.nonceBefore !== props.account.nonceAfter;
	const hasStorageChanges = props.account.storage && props.account.storage.length > 0;
	const changeCount = () => {
		let count = 0;
		if (hasBalanceChange) count++;
		if (hasNonceChange) count++;
		if (hasStorageChanges) count += props.account.storage!.length;
		return count;
	};

	return (
		<div
			style={{
				border: "1px solid var(--color-border)",
				"border-radius": "6px",
				overflow: "hidden",
				background: "var(--color-bg)",
			}}
		>
			<div
				style={{
					display: "flex",
					"align-items": "center",
					gap: "12px",
					padding: "12px 16px",
					cursor: "pointer",
					background: props.expanded ? "var(--color-bg-panel)" : "transparent",
				}}
				onClick={props.onToggle}
			>
				<button
					type="button"
					style={{
						background: "transparent",
						border: "none",
						color: "var(--color-text-muted)",
						cursor: "pointer",
						padding: "0",
						display: "flex",
					}}
					aria-label={props.expanded ? "Collapse" : "Expand"}
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						style={{
							transform: props.expanded ? "rotate(90deg)" : "rotate(0deg)",
							transition: "transform 0.15s ease",
						}}
					>
						<polyline points="9 18 15 12 9 6" />
					</svg>
				</button>

				<AddressChip
					address={props.account.address}
					label={props.account.name}
					isContract={props.account.isContract}
				/>

				<span
					style={{
						background: "var(--color-bg-panel)",
						color: "var(--color-text-muted)",
						padding: "2px 8px",
						"border-radius": "10px",
						"font-size": "11px",
					}}
				>
					{changeCount()} change{changeCount() !== 1 ? "s" : ""}
				</span>

				<Show when={props.account.codeChanged}>
					<span
						style={{
							background: "rgba(245, 158, 11, 0.15)",
							color: "var(--color-warning)",
							padding: "2px 8px",
							"border-radius": "4px",
							"font-size": "11px",
							"font-weight": "500",
						}}
					>
						Code Changed
					</span>
				</Show>
			</div>

			<Show when={props.expanded}>
				<div
					style={{
						padding: "16px",
						"border-top": "1px solid var(--color-border)",
						display: "flex",
						"flex-direction": "column",
						gap: "16px",
					}}
				>
					<Show when={hasBalanceChange}>
						<div>
							<h4 style={{ "font-size": "11px", color: "var(--color-text-muted)", "margin-bottom": "8px" }}>BALANCE</h4>
							<ValueChange
								before={props.account.balanceBefore}
								after={props.account.balanceAfter}
								type="eth"
							/>
						</div>
					</Show>

					<Show when={hasNonceChange}>
						<div>
							<h4 style={{ "font-size": "11px", color: "var(--color-text-muted)", "margin-bottom": "8px" }}>NONCE</h4>
							<ValueChange
								before={props.account.nonceBefore}
								after={props.account.nonceAfter}
								type="number"
							/>
						</div>
					</Show>

					<Show when={hasStorageChanges}>
						<div>
							<h4 style={{ "font-size": "11px", color: "var(--color-text-muted)", "margin-bottom": "8px" }}>STORAGE</h4>
							<div
								style={{
									display: "flex",
									"flex-direction": "column",
									gap: "8px",
								}}
							>
								<For each={props.account.storage}>
									{(change) => (
										<div
											style={{
												background: "var(--color-bg-panel)",
												"border-radius": "4px",
												padding: "10px 12px",
											}}
										>
											<div style={{ display: "flex", "align-items": "center", gap: "8px", "margin-bottom": "8px" }}>
												<span style={{ "font-size": "11px", color: "var(--color-text-muted)" }}>Slot:</span>
												<span
													class="mono"
													style={{
														"font-size": "11px",
														background: "var(--color-bg)",
														padding: "2px 6px",
														"border-radius": "3px",
													}}
												>
													{change.slot.length > 20 ? `${change.slot.slice(0, 10)}...${change.slot.slice(-8)}` : change.slot}
												</span>
												<Show when={change.variableName}>
													<span
														style={{
															"font-size": "11px",
															color: "var(--color-primary)",
															"font-weight": "500",
														}}
													>
														{change.variableName}
													</span>
												</Show>
											</div>
											<div style={{ display: "flex", "align-items": "flex-start", gap: "8px" }}>
												<div style={{ flex: "1", "min-width": "0" }}>
													<div style={{ "font-size": "10px", color: "var(--color-text-muted)", "margin-bottom": "2px" }}>Before</div>
													<div
														class="mono"
														style={{
															"font-size": "11px",
															"word-break": "break-all",
															color: "var(--color-text-muted)",
														}}
													>
														{change.oldValue}
													</div>
												</div>
												<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" stroke-width="2" style={{ "flex-shrink": "0", "margin-top": "14px" }}>
													<path d="M5 12h14M12 5l7 7-7 7" />
												</svg>
												<div style={{ flex: "1", "min-width": "0" }}>
													<div style={{ "font-size": "10px", color: "var(--color-success)", "margin-bottom": "2px" }}>After</div>
													<div
														class="mono"
														style={{
															"font-size": "11px",
															"word-break": "break-all",
															color: "var(--color-success)",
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
	const [searchQuery, setSearchQuery] = createSignal("");
	const [filterType, setFilterType] = createSignal<"all" | "balance" | "storage">("all");
	const [expandedAccounts, setExpandedAccounts] = createSignal<Set<string>>(new Set());

	const filteredChanges = () => {
		let changes = props.changes;

		const query = searchQuery().toLowerCase();
		if (query) {
			changes = changes.filter(c =>
				c.address.toLowerCase().includes(query) ||
				c.name?.toLowerCase().includes(query) ||
				c.storage?.some(s =>
					s.slot.toLowerCase().includes(query) ||
					s.variableName?.toLowerCase().includes(query)
				)
			);
		}

		if (filterType() === "balance") {
			changes = changes.filter(c => c.balanceBefore !== c.balanceAfter);
		} else if (filterType() === "storage") {
			changes = changes.filter(c => c.storage && c.storage.length > 0);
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
		setExpandedAccounts(new Set(props.changes.map(c => c.address)));
	};

	const collapseAll = () => {
		setExpandedAccounts(new Set<string>());
	};

	return (
		<div class="tx-state-changes">
			<div
				class="state-toolbar"
				style={{
					display: "flex",
					"align-items": "center",
					gap: "12px",
					padding: "12px 16px",
					"border-bottom": "1px solid var(--color-border)",
					"flex-wrap": "wrap",
				}}
			>
				<input
					type="text"
					placeholder="Search address or slot..."
					value={searchQuery()}
					onInput={(e) => setSearchQuery(e.currentTarget.value)}
					style={{
						padding: "6px 10px",
						background: "var(--color-bg)",
						border: "1px solid var(--color-border)",
						"border-radius": "4px",
						color: "var(--color-text)",
						"font-size": "12px",
						outline: "none",
						"min-width": "180px",
					}}
				/>

				<div
					style={{
						display: "flex",
						background: "var(--color-bg)",
						"border-radius": "4px",
						padding: "2px",
					}}
				>
					<For each={[{ id: "all", label: "All" }, { id: "balance", label: "Balance" }, { id: "storage", label: "Storage" }] as const}>
						{(filter) => (
							<button
								type="button"
								onClick={() => setFilterType(filter.id)}
								style={{
									background: filterType() === filter.id ? "var(--color-bg-panel)" : "transparent",
									border: "none",
									"border-radius": "3px",
									padding: "4px 10px",
									"font-size": "11px",
									color: filterType() === filter.id ? "var(--color-text)" : "var(--color-text-muted)",
									cursor: "pointer",
								}}
							>
								{filter.label}
							</button>
						)}
					</For>
				</div>

				<div style={{ "margin-left": "auto", display: "flex", gap: "8px" }}>
					<button
						type="button"
						onClick={expandAll}
						style={{
							background: "transparent",
							border: "1px solid var(--color-border)",
							"border-radius": "4px",
							padding: "4px 8px",
							"font-size": "11px",
							color: "var(--color-text-muted)",
							cursor: "pointer",
						}}
					>
						Expand All
					</button>
					<button
						type="button"
						onClick={collapseAll}
						style={{
							background: "transparent",
							border: "1px solid var(--color-border)",
							"border-radius": "4px",
							padding: "4px 8px",
							"font-size": "11px",
							color: "var(--color-text-muted)",
							cursor: "pointer",
						}}
					>
						Collapse All
					</button>
				</div>
			</div>

			<div
				class="state-list"
				style={{
					padding: "16px",
					display: "flex",
					"flex-direction": "column",
					gap: "8px",
					"max-height": "500px",
					overflow: "auto",
				}}
			>
				<Show
					when={filteredChanges().length > 0}
					fallback={
						<div
							style={{
								padding: "32px",
								"text-align": "center",
								color: "var(--color-text-muted)",
							}}
						>
							{props.changes.length === 0 ? "No state changes" : "No matching state changes"}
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
