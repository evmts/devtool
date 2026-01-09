import { createSignal, onCleanup, onMount } from 'solid-js';

export default function SearchHero() {
	const [query, setQuery] = createSignal('');

	const handleSearch = (e: Event) => {
		e.preventDefault();
		const q = query().trim();
		if (!q) return;

		// Detect query type and navigate
		if (q.startsWith('0x')) {
			if (q.length === 66) {
				window.location.href = `/app/tx/${q}`;
				return;
			}
			if (q.length === 42) {
				window.location.href = `/app/address/${q}`;
				return;
			}
			window.location.href = `/app/search?q=${encodeURIComponent(q)}`;
		} else if (/^\d+$/.test(q)) {
			window.location.href = `/app/block/${q}`;
		} else {
			window.location.href = `/app/search?q=${encodeURIComponent(q)}`;
		}
	};

	// Keyboard shortcut to focus search
	onMount(() => {
		const handleKeydown = (e: KeyboardEvent) => {
			if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
				e.preventDefault();
				document.getElementById('landing-search')?.focus();
			}
			if (
				e.key === '/' &&
				document.activeElement?.tagName !== 'INPUT' &&
				document.activeElement?.tagName !== 'TEXTAREA' &&
				!(document.activeElement as HTMLElement)?.isContentEditable
			) {
				e.preventDefault();
				document.getElementById('landing-search')?.focus();
			}
		};
		window.addEventListener('keydown', handleKeydown);
		onCleanup(() => window.removeEventListener('keydown', handleKeydown));
	});

	return (
		<div class="search-hero">
			<form onSubmit={handleSearch} class="search-hero-form">
				<input
					id="landing-search"
					type="text"
					class="search-hero-input"
					placeholder="Search tx hash, address, or block..."
					value={query()}
					onInput={(e) => setQuery(e.currentTarget.value)}
					autocomplete="off"
					spellcheck={false}
				/>
				<div class="search-hero-icon">
					<svg
						aria-hidden="true"
						width="20"
						height="20"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<circle cx="11" cy="11" r="8" />
						<line x1="21" y1="21" x2="16.65" y2="16.65" />
					</svg>
				</div>
			</form>
			<p class="search-hero-hint">
				Press <kbd>/</kbd> or <kbd>Cmd</kbd>+<kbd>K</kbd> to focus
			</p>
		</div>
	);
}
