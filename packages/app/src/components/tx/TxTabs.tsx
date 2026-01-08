import { createSignal, For, Show, type JSX } from "solid-js";

export type TabId = "overview" | "trace" | "events" | "state";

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
	children: JSX.Element;
}

export default function TxTabs(props: TxTabsProps) {
	const tabs: Tab[] = [
		{ id: "overview", label: "Overview" },
		{ id: "trace", label: "Trace" },
		{ id: "events", label: "Events", count: props.eventCount },
		{ id: "state", label: "State Changes", count: props.stateChangeCount },
	];

	return (
		<div class="tx-tabs">
			<div
				class="tab-list"
				role="tablist"
				style={{
					display: "flex",
					gap: "4px",
					background: "var(--color-bg-elevated)",
					padding: "4px",
					"border-radius": "8px",
					"margin-bottom": "16px",
				}}
			>
				<For each={tabs}>
					{(tab) => (
						<button
							type="button"
							role="tab"
							aria-selected={props.activeTab === tab.id}
							onClick={() => props.onTabChange(tab.id)}
							style={{
								background: props.activeTab === tab.id ? "var(--color-bg-panel)" : "transparent",
								border: "none",
								"border-radius": "6px",
								padding: "8px 16px",
								color: props.activeTab === tab.id ? "var(--color-text)" : "var(--color-text-muted)",
								"font-size": "13px",
								"font-weight": props.activeTab === tab.id ? "500" : "400",
								cursor: "pointer",
								display: "flex",
								"align-items": "center",
								gap: "6px",
								transition: "background 0.15s ease, color 0.15s ease",
							}}
						>
							{tab.label}
							<Show when={tab.count !== undefined && tab.count > 0}>
								<span
									style={{
										background: props.activeTab === tab.id ? "var(--color-primary)" : "var(--color-border)",
										color: props.activeTab === tab.id ? "#fff" : "var(--color-text-muted)",
										"font-size": "10px",
										padding: "2px 6px",
										"border-radius": "10px",
										"font-weight": "500",
									}}
								>
									{tab.count}
								</span>
							</Show>
						</button>
					)}
				</For>
			</div>

			<div
				class="tab-content"
				role="tabpanel"
				style={{
					background: "var(--color-bg-elevated)",
					border: "1px solid var(--color-border)",
					"border-radius": "8px",
					"min-height": "300px",
				}}
			>
				{props.children}
			</div>
		</div>
	);
}
