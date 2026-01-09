import { createSignal, onCleanup, onMount } from 'solid-js';
import './TopBar.css';

type ConnectionStatus = 'online' | 'offline' | 'syncing';

function StatusDot(props: { status: ConnectionStatus }) {
	return <span class={`status-dot ${props.status}`} aria-hidden="true" />;
}

export default function TopBar() {
	const [query, setQuery] = createSignal('');
	const [status, setStatus] = createSignal<ConnectionStatus>(
		typeof navigator !== 'undefined' && navigator.onLine ? 'online' : 'offline'
	);

	onMount(() => {
		const handleOnline = () => setStatus('online');
		const handleOffline = () => setStatus('offline');
		window.addEventListener('online', handleOnline);
		window.addEventListener('offline', handleOffline);
		onCleanup(() => {
			window.removeEventListener('online', handleOnline);
			window.removeEventListener('offline', handleOffline);
		});
	});

	const handleSearch = (e: Event) => {
		e.preventDefault();
		const q = query().trim();
		if (!q) return;

		// Detect query type and navigate
		if (q.startsWith('0x')) {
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
		<header class="top-bar">
			<form onSubmit={handleSearch} class="search-form">
				<div class="search-icon">
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<title>Search</title>
						<circle cx="11" cy="11" r="8" />
						<line x1="21" y1="21" x2="16.65" y2="16.65" />
					</svg>
				</div>
				<input
					type="search"
					placeholder="Search tx hash, address, or block..."
					value={query()}
					onInput={(e) => setQuery(e.currentTarget.value)}
					class="search-input"
					aria-label="Search transactions, addresses, or blocks"
					data-testid="search-input"
				/>
			</form>

			<div class="status-indicator">
				<StatusDot status={status()} />
				<span>
					{status() === 'online' ? 'Online' : status() === 'offline' ? 'Offline' : 'Syncing'}
				</span>
			</div>

			<button type="button" aria-label="Settings" class="icon-button">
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
					<title>Settings</title>
					<circle cx="12" cy="12" r="3" />
					<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
				</svg>
			</button>
		</header>
	);
}
