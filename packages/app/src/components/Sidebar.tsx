import { For, createSignal, onCleanup, onMount } from 'solid-js';
import './Sidebar.css';

interface NavItem {
	label: string;
	href: string;
	icon: string;
}

const navItems: NavItem[] = [
	{ label: 'Dashboard', href: '/app', icon: 'home' },
	{ label: 'Blocks', href: '/app/blocks', icon: 'cube' },
	{ label: 'Simulate', href: '/app/simulate', icon: 'play' },
	{ label: 'UserOps', href: '/app/userops', icon: 'user' },
];

function NavIcon(props: { name: string }) {
	const icons: Record<string, string> = {
		home: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
		cube: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
		play: 'M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
		user: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
	};
	return (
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
			<title>{props.name} icon</title>
			<path d={icons[props.name] || icons.home} />
		</svg>
	);
}

export default function Sidebar() {
	const [collapsed, setCollapsed] = createSignal(false);
	const [currentPath, setCurrentPath] = createSignal(
		typeof window !== 'undefined' ? window.location.pathname : '/app'
	);

	onMount(() => {
		const handlePopState = () => setCurrentPath(window.location.pathname);
		window.addEventListener('popstate', handlePopState);
		// Also listen for Astro view transitions
		document.addEventListener('astro:page-load', handlePopState);
		onCleanup(() => {
			window.removeEventListener('popstate', handlePopState);
			document.removeEventListener('astro:page-load', handlePopState);
		});
	});

	return (
		<aside class="sidebar" classList={{ collapsed: collapsed() }}>
			<div class="sidebar-header">
				{!collapsed() && <span class="sidebar-title">Base Explorer</span>}
				<button
					type="button"
					onClick={() => setCollapsed(!collapsed())}
					class="collapse-button"
					aria-label={collapsed() ? 'Expand sidebar' : 'Collapse sidebar'}
				>
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
					>
						<title>{collapsed() ? 'Expand sidebar' : 'Collapse sidebar'}</title>
						<path
							d={collapsed() ? 'M13 5l7 7-7 7M5 5l7 7-7 7' : 'M11 19l-7-7 7-7M19 19l-7-7 7-7'}
						/>
					</svg>
				</button>
			</div>
			<nav class="sidebar-nav">
				<For each={navItems}>
					{(item) => (
						<a
							href={item.href}
							class="nav-item"
							classList={{ active: currentPath() === item.href }}
							aria-label={item.label}
							title={collapsed() ? item.label : undefined}
						>
							<NavIcon name={item.icon} />
							<span class="nav-text">{item.label}</span>
						</a>
					)}
				</For>
			</nav>
		</aside>
	);
}
