import { For, type JSX, Show, createSignal } from 'solid-js';

export type TabId = 'overview' | 'trace' | 'events' | 'state';

interface Tab {
	id: TabId;
	label: string;
	count?: number;
}

interface TxTabsProps {
	activeTab: TabId;
	onTabChange: (tab: TabId) => void;
	eventCount?: number;
	stateChangeCount?: number;
	children?: JSX.Element;
}

export default function TxTabs(props: TxTabsProps) {
	const tabs: Tab[] = [
		{ id: 'overview', label: 'Overview' },
		{ id: 'trace', label: 'Trace' },
		{ id: 'events', label: 'Events', count: props.eventCount },
		{ id: 'state', label: 'State Changes', count: props.stateChangeCount },
	];

	return (
		<div>
			<div class="tab-list" role="tablist">
				<For each={tabs}>
					{(tab) => (
						<button
							type="button"
							role="tab"
							aria-selected={props.activeTab === tab.id}
							onClick={() => props.onTabChange(tab.id)}
							class="tab-btn btn"
							classList={{ active: props.activeTab === tab.id }}
						>
							{tab.label}
							<Show when={tab.count !== undefined && tab.count > 0}>
								<span
									class="tab-count"
									style={{
										background:
											props.activeTab === tab.id ? 'var(--color-primary)' : 'var(--color-border)',
										color: props.activeTab === tab.id ? '#fff' : 'var(--color-text-muted)',
									}}
								>
									{tab.count}
								</span>
							</Show>
						</button>
					)}
				</For>
			</div>

			<Show when={props.children}>
				<div class="tab-content" role="tabpanel">
					{props.children}
				</div>
			</Show>
		</div>
	);
}
