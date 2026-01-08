import { createSignal, onMount, onCleanup } from "solid-js";

type ConnectionStatus = "online" | "offline" | "syncing";

function StatusDot(props: { status: ConnectionStatus }) {
	const colors: Record<ConnectionStatus, string> = {
		online: "var(--color-success)",
		offline: "var(--color-error)",
		syncing: "var(--color-warning)",
	};
	return (
		<span
			style={{
				width: "8px",
				height: "8px",
				"border-radius": "50%",
				background: colors[props.status],
				display: "inline-block",
			}}
			aria-hidden="true"
		/>
	);
}

export default function TopBar() {
	const [query, setQuery] = createSignal("");
	const [status, setStatus] = createSignal<ConnectionStatus>(
		typeof navigator !== "undefined" && navigator.onLine ? "online" : "offline",
	);

	onMount(() => {
		const handleOnline = () => setStatus("online");
		const handleOffline = () => setStatus("offline");
		window.addEventListener("online", handleOnline);
		window.addEventListener("offline", handleOffline);
		onCleanup(() => {
			window.removeEventListener("online", handleOnline);
			window.removeEventListener("offline", handleOffline);
		});
	});

	const handleSearch = (e: Event) => {
		e.preventDefault();
		const q = query().trim();
		if (!q) return;

		// Detect query type and navigate
		if (q.startsWith("0x")) {
			if (q.length === 66) {
				// tx hash
				window.location.href = `/app/tx/${q}`;
				return;
			}
			if (q.length === 42) {
				// address
				window.location.href = `/app/address/${q}`;
				return;
			}
			// Invalid hex length - fallback to search
			window.location.href = `/app/search?q=${encodeURIComponent(q)}`;
		} else if (/^\d+$/.test(q)) {
			// block number
			window.location.href = `/app/block/${q}`;
		} else {
			// fallback search
			window.location.href = `/app/search?q=${encodeURIComponent(q)}`;
		}
	};

	return (
		<header
			style={{
				height: "var(--topbar-height)",
				background: "var(--color-bg-elevated)",
				"border-bottom": "1px solid var(--color-border)",
				display: "flex",
				"align-items": "center",
				padding: "0 16px",
				gap: "16px",
			}}
		>
			<form
				onSubmit={handleSearch}
				style={{
					flex: 1,
					"max-width": "600px",
				}}
			>
				<input
					type="text"
					placeholder="Search tx hash, address, or block..."
					value={query()}
					onInput={(e) => setQuery(e.currentTarget.value)}
					style={{
						width: "100%",
						padding: "8px 12px",
						background: "var(--color-bg-panel)",
						border: "1px solid var(--color-border)",
						"border-radius": "6px",
						color: "var(--color-text)",
						"font-size": "14px",
						outline: "none",
					}}
					aria-label="Search transactions, addresses, or blocks"
				/>
			</form>

			<div
				style={{
					display: "flex",
					"align-items": "center",
					gap: "8px",
					color: "var(--color-text-muted)",
					"font-size": "13px",
				}}
			>
				<StatusDot status={status()} />
				<span>
					{status() === "online"
						? "Online"
						: status() === "offline"
							? "Offline"
							: "Syncing"}
				</span>
			</div>

			<button
				type="button"
				aria-label="Settings"
				style={{
					background: "transparent",
					border: "none",
					color: "var(--color-text-muted)",
					cursor: "pointer",
					padding: "8px",
					display: "flex",
					"align-items": "center",
					"justify-content": "center",
				}}
			>
				<svg
					width="20"
					height="20"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<circle cx="12" cy="12" r="3" />
					<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
				</svg>
			</button>
		</header>
	);
}
