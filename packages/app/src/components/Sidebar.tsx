import { createSignal, For, onMount, onCleanup } from "solid-js";

interface NavItem {
	label: string;
	href: string;
	icon: string;
}

const navItems: NavItem[] = [
	{ label: "Dashboard", href: "/app", icon: "home" },
	{ label: "Blocks", href: "/app/blocks", icon: "cube" },
	{ label: "Simulate", href: "/app/simulate", icon: "play" },
	{ label: "UserOps", href: "/app/userops", icon: "user" },
];

function NavIcon(props: { name: string }) {
	const icons: Record<string, string> = {
		home: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
		cube: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
		play: "M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
		user: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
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
			<path d={icons[props.name] || icons.home} />
		</svg>
	);
}

export default function Sidebar() {
	const [collapsed, setCollapsed] = createSignal(false);
	const [currentPath, setCurrentPath] = createSignal(
		typeof window !== "undefined" ? window.location.pathname : "/app",
	);

	onMount(() => {
		const handlePopState = () => setCurrentPath(window.location.pathname);
		window.addEventListener("popstate", handlePopState);
		// Also listen for Astro view transitions
		document.addEventListener("astro:page-load", handlePopState);
		onCleanup(() => {
			window.removeEventListener("popstate", handlePopState);
			document.removeEventListener("astro:page-load", handlePopState);
		});
	});

	return (
		<aside
			class="sidebar"
			classList={{ collapsed: collapsed() }}
			style={{
				width: collapsed() ? "60px" : "var(--sidebar-width)",
				"min-width": collapsed() ? "60px" : "var(--sidebar-width)",
				background: "var(--color-bg-elevated)",
				"border-right": "1px solid var(--color-border)",
				display: "flex",
				"flex-direction": "column",
				transition: "width 0.2s ease",
			}}
		>
			<div
				style={{
					padding: "16px",
					"border-bottom": "1px solid var(--color-border)",
					display: "flex",
					"align-items": "center",
					"justify-content": collapsed() ? "center" : "space-between",
				}}
			>
				{!collapsed() && (
					<span style={{ "font-weight": "600", "font-size": "14px" }}>
						Base Explorer
					</span>
				)}
				<button
					onClick={() => setCollapsed(!collapsed())}
					style={{
						background: "transparent",
						border: "none",
						color: "var(--color-text-muted)",
						cursor: "pointer",
						padding: "4px",
						display: "flex",
						"align-items": "center",
						"justify-content": "center",
					}}
					aria-label={collapsed() ? "Expand sidebar" : "Collapse sidebar"}
				>
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
					>
						<path
							d={
								collapsed()
									? "M13 5l7 7-7 7M5 5l7 7-7 7"
									: "M11 19l-7-7 7-7M19 19l-7-7 7-7"
							}
						/>
					</svg>
				</button>
			</div>
			<nav style={{ flex: 1, padding: "8px" }}>
				<For each={navItems}>
					{(item) => (
						<a
							href={item.href}
							aria-label={item.label}
							title={collapsed() ? item.label : undefined}
							style={{
								display: "flex",
								"align-items": "center",
								gap: collapsed() ? "0" : "12px",
								padding: "10px 12px",
								"border-radius": "6px",
								color:
									currentPath() === item.href
										? "var(--color-text)"
										: "var(--color-text-muted)",
								background:
									currentPath() === item.href
										? "var(--color-bg-panel)"
										: "transparent",
								"text-decoration": "none",
								"font-size": "14px",
								transition: "background 0.15s ease",
								"justify-content": collapsed() ? "center" : "flex-start",
							}}
						>
							<NavIcon name={item.icon} />
							{!collapsed() && <span>{item.label}</span>}
						</a>
					)}
				</For>
			</nav>
		</aside>
	);
}
