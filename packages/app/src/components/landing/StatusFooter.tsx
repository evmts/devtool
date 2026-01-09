import { createSignal, onCleanup, onMount } from 'solid-js';

type ConnectionStatus = 'online' | 'offline' | 'syncing';

export default function StatusFooter() {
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

	return (
		<div class="landing-status">
			<span class={`landing-status-dot ${status()}`} />
			<span>
				{status() === 'online' ? 'Online' : status() === 'offline' ? 'Offline' : 'Syncing'}
			</span>
			<span style={{ color: 'var(--color-text-muted)', opacity: 0.6 }}>&middot; Base Mainnet</span>
		</div>
	);
}
