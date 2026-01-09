import { For, Show, createSignal } from 'solid-js';

export interface TxEvent {
	name?: string;
	signature?: string;
	contractAddress: string;
	contractName?: string;
	topics: string[];
	data: string;
	logIndex: number;
	decodedParams?: { name: string; type: string; value: string; indexed: boolean }[];
}

interface TxEventsProps {
	events: TxEvent[];
}

function AddressChip(props: { address: string; label?: string }) {
	return (
		<a
			href={`/app/address/${props.address}`}
			class="mono"
			style={{
				display: 'inline-flex',
				'align-items': 'center',
				gap: '4px',
				background: 'var(--color-bg-panel)',
				padding: '2px 6px',
				'border-radius': '3px',
				'font-size': '11px',
				color: 'var(--color-primary)',
				'text-decoration': 'none',
			}}
			title={props.address}
		>
			<Show when={props.label}>
				<span style={{ color: 'var(--color-text-muted)', 'font-family': 'var(--font-sans)' }}>
					{props.label}
				</span>
			</Show>
			{props.address.slice(0, 6)}...{props.address.slice(-4)}
		</a>
	);
}

function EventCard(props: { event: TxEvent; expanded: boolean; onToggle: () => void }) {
	return (
		<div
			style={{
				border: '1px solid var(--color-border)',
				'border-radius': '6px',
				overflow: 'hidden',
				background: 'var(--color-bg)',
			}}
		>
			<button
				type="button"
				style={{
					display: 'flex',
					'align-items': 'center',
					gap: '12px',
					padding: '12px 16px',
					cursor: 'pointer',
					background: props.expanded ? 'var(--color-bg-panel)' : 'transparent',
					width: '100%',
					border: 'none',
					'text-align': 'left',
					font: 'inherit',
					color: 'inherit',
				}}
				onClick={props.onToggle}
				aria-expanded={props.expanded}
			>
				<span
					style={{
						color: 'var(--color-text-muted)',
						padding: '0',
						display: 'flex',
					}}
					aria-hidden="true"
				>
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						style={{
							transform: props.expanded ? 'rotate(90deg)' : 'rotate(0deg)',
							transition: 'transform 0.15s ease',
						}}
						aria-hidden="true"
					>
						<polyline points="9 18 15 12 9 6" />
					</svg>
				</span>

				<span
					style={{
						'font-size': '11px',
						color: 'var(--color-text-muted)',
						'min-width': '24px',
					}}
				>
					#{props.event.logIndex}
				</span>

				<span
					style={{
						background: 'var(--color-primary)',
						color: '#fff',
						padding: '2px 8px',
						'border-radius': '4px',
						'font-size': '12px',
						'font-weight': '500',
					}}
				>
					{props.event.name || 'Unknown Event'}
				</span>

				<AddressChip address={props.event.contractAddress} label={props.event.contractName} />

				<Show when={!props.event.name}>
					<span
						class="mono"
						style={{
							'font-size': '10px',
							color: 'var(--color-text-muted)',
							'margin-left': 'auto',
						}}
					>
						{props.event.topics[0]?.slice(0, 10)}...
					</span>
				</Show>
			</button>

			<Show when={props.expanded}>
				<div
					style={{
						padding: '16px',
						'border-top': '1px solid var(--color-border)',
					}}
				>
					<Show when={props.event.decodedParams && props.event.decodedParams.length > 0}>
						<div style={{ 'margin-bottom': '16px' }}>
							<h4
								style={{
									'font-size': '11px',
									color: 'var(--color-text-muted)',
									'margin-bottom': '8px',
								}}
							>
								PARAMETERS
							</h4>
							<table style={{ width: '100%', 'border-collapse': 'collapse', 'font-size': '12px' }}>
								<thead>
									<tr>
										<th
											style={{
												'text-align': 'left',
												padding: '4px 8px',
												color: 'var(--color-text-muted)',
												'font-weight': '500',
											}}
										>
											Name
										</th>
										<th
											style={{
												'text-align': 'left',
												padding: '4px 8px',
												color: 'var(--color-text-muted)',
												'font-weight': '500',
											}}
										>
											Type
										</th>
										<th
											style={{
												'text-align': 'left',
												padding: '4px 8px',
												color: 'var(--color-text-muted)',
												'font-weight': '500',
											}}
										>
											Indexed
										</th>
										<th
											style={{
												'text-align': 'left',
												padding: '4px 8px',
												color: 'var(--color-text-muted)',
												'font-weight': '500',
											}}
										>
											Value
										</th>
									</tr>
								</thead>
								<tbody>
									<For each={props.event.decodedParams}>
										{(param) => (
											<tr style={{ 'border-top': '1px solid var(--color-border)' }}>
												<td style={{ padding: '6px 8px' }}>{param.name}</td>
												<td
													class="mono"
													style={{ padding: '6px 8px', color: 'var(--color-text-muted)' }}
												>
													{param.type}
												</td>
												<td style={{ padding: '6px 8px' }}>{param.indexed ? 'Yes' : 'No'}</td>
												<td class="mono" style={{ padding: '6px 8px', 'word-break': 'break-all' }}>
													{param.type === 'address' ? (
														<AddressChip address={param.value} />
													) : (
														param.value
													)}
												</td>
											</tr>
										)}
									</For>
								</tbody>
							</table>
						</div>
					</Show>

					<div style={{ 'margin-bottom': '12px' }}>
						<h4
							style={{
								'font-size': '11px',
								color: 'var(--color-text-muted)',
								'margin-bottom': '8px',
							}}
						>
							TOPICS
						</h4>
						<div style={{ display: 'flex', 'flex-direction': 'column', gap: '4px' }}>
							<For each={props.event.topics}>
								{(topic, i) => (
									<div style={{ display: 'flex', gap: '8px', 'align-items': 'flex-start' }}>
										<span
											style={{
												'font-size': '11px',
												color: 'var(--color-text-muted)',
												'min-width': '16px',
											}}
										>
											[{i()}]
										</span>
										<span
											class="mono"
											style={{
												'font-size': '11px',
												'word-break': 'break-all',
												background: 'var(--color-bg-panel)',
												padding: '4px 6px',
												'border-radius': '3px',
											}}
										>
											{topic}
										</span>
									</div>
								)}
							</For>
						</div>
					</div>

					<Show when={props.event.data && props.event.data !== '0x'}>
						<div>
							<h4
								style={{
									'font-size': '11px',
									color: 'var(--color-text-muted)',
									'margin-bottom': '8px',
								}}
							>
								DATA
							</h4>
							<div
								class="mono"
								style={{
									'font-size': '11px',
									'word-break': 'break-all',
									background: 'var(--color-bg-panel)',
									padding: '8px',
									'border-radius': '4px',
									'max-height': '100px',
									overflow: 'auto',
								}}
							>
								{props.event.data}
							</div>
						</div>
					</Show>
				</div>
			</Show>
		</div>
	);
}

export default function TxEvents(props: TxEventsProps) {
	const [searchQuery, setSearchQuery] = createSignal('');
	const [filterContract, setFilterContract] = createSignal<string | null>(null);
	const [expandedEvents, setExpandedEvents] = createSignal<Set<number>>(new Set());

	const uniqueContracts = () => {
		const contracts = new Map<string, string | undefined>();
		for (const event of props.events) {
			if (!contracts.has(event.contractAddress)) {
				contracts.set(event.contractAddress, event.contractName);
			}
		}
		return Array.from(contracts.entries());
	};

	const filteredEvents = () => {
		let events = props.events;

		const contract = filterContract();
		if (contract) {
			events = events.filter((e) => e.contractAddress === contract);
		}

		const query = searchQuery().toLowerCase();
		if (query) {
			events = events.filter(
				(e) =>
					e.name?.toLowerCase().includes(query) ||
					e.contractAddress.toLowerCase().includes(query) ||
					e.contractName?.toLowerCase().includes(query) ||
					e.topics.some((t) => t.toLowerCase().includes(query))
			);
		}

		return events;
	};

	const toggleEvent = (logIndex: number) => {
		const expanded = new Set(expandedEvents());
		if (expanded.has(logIndex)) {
			expanded.delete(logIndex);
		} else {
			expanded.add(logIndex);
		}
		setExpandedEvents(expanded);
	};

	const expandAll = () => {
		setExpandedEvents(new Set(props.events.map((e) => e.logIndex)));
	};

	const collapseAll = () => {
		setExpandedEvents(new Set<number>());
	};

	return (
		<div class="tx-events">
			<div
				class="events-toolbar"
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
					placeholder="Search events..."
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
						'min-width': '150px',
					}}
				/>

				<Show when={uniqueContracts().length > 1}>
					<select
						value={filterContract() || ''}
						onChange={(e) => setFilterContract(e.currentTarget.value || null)}
						style={{
							padding: '6px 10px',
							background: 'var(--color-bg)',
							border: '1px solid var(--color-border)',
							'border-radius': '4px',
							color: 'var(--color-text)',
							'font-size': '12px',
							outline: 'none',
						}}
					>
						<option value="">All Contracts</option>
						<For each={uniqueContracts()}>
							{([address, name]) => (
								<option value={address}>{name || `${address.slice(0, 8)}...`}</option>
							)}
						</For>
					</select>
				</Show>

				<div style={{ 'margin-left': 'auto', display: 'flex', gap: '8px' }}>
					<button
						type="button"
						onClick={expandAll}
						style={{
							background: 'transparent',
							border: '1px solid var(--color-border)',
							'border-radius': '4px',
							padding: '4px 8px',
							'font-size': '11px',
							color: 'var(--color-text-muted)',
							cursor: 'pointer',
						}}
					>
						Expand All
					</button>
					<button
						type="button"
						onClick={collapseAll}
						style={{
							background: 'transparent',
							border: '1px solid var(--color-border)',
							'border-radius': '4px',
							padding: '4px 8px',
							'font-size': '11px',
							color: 'var(--color-text-muted)',
							cursor: 'pointer',
						}}
					>
						Collapse All
					</button>
				</div>
			</div>

			<div
				class="events-list"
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
					when={filteredEvents().length > 0}
					fallback={
						<div
							style={{
								padding: '32px',
								'text-align': 'center',
								color: 'var(--color-text-muted)',
							}}
						>
							{props.events.length === 0 ? 'No events emitted' : 'No matching events'}
						</div>
					}
				>
					<For each={filteredEvents()}>
						{(event) => (
							<EventCard
								event={event}
								expanded={expandedEvents().has(event.logIndex)}
								onToggle={() => toggleEvent(event.logIndex)}
							/>
						)}
					</For>
				</Show>
			</div>
		</div>
	);
}
