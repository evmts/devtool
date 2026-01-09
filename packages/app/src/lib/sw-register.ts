/**
 * Service Worker registration for client-side.
 * Handles registration, updates, and message passing with SW.
 */

import { getToken, refreshToken } from './auth.js';
import type { SourceMapBundle, SourceMapRequest, SourceMapResponse } from './source-map-types.js';

let registration: ServiceWorkerRegistration | null = null;
let initialized = false;

/** Register the service worker */
export async function registerSW(): Promise<ServiceWorkerRegistration | null> {
	if (!('serviceWorker' in navigator)) {
		console.warn('[SW] Service workers not supported');
		return null;
	}

	// Prevent duplicate listener registration
	if (initialized) {
		return registration;
	}

	try {
		registration = await navigator.serviceWorker.register('/sw.js', {
			scope: '/',
		});

		console.log('[SW] Registered:', registration.scope);

		// Listen for updates
		registration.addEventListener('updatefound', () => {
			const installing = registration?.installing;
			if (installing) {
				installing.addEventListener('statechange', () => {
					if (installing.state === 'installed' && navigator.serviceWorker.controller) {
						// New SW installed, notify user for refresh
						onSWUpdate();
					}
				});
			}
		});

		// Send initial token to SW and start sync
		if (navigator.serviceWorker.controller) {
			sendTokenToSW();
			startSync();
		}

		// Handle SW controller change (new SW activated)
		navigator.serviceWorker.addEventListener('controllerchange', () => {
			sendTokenToSW();
			startSync();
		});

		// Listen for messages from SW
		navigator.serviceWorker.addEventListener('message', handleSWMessage);

		initialized = true;
		return registration;
	} catch (err) {
		console.error('[SW] Registration failed:', err);
		return null;
	}
}

/** Unregister the service worker */
export async function unregisterSW(): Promise<boolean> {
	if (!registration) return false;

	try {
		const success = await registration.unregister();
		if (success) {
			registration = null;
			console.log('[SW] Unregistered');
		}
		return success;
	} catch (err) {
		console.error('[SW] Unregister failed:', err);
		return false;
	}
}

/** Check for SW updates */
export async function checkForUpdates(): Promise<void> {
	if (!registration) return;

	try {
		await registration.update();
	} catch (err) {
		console.error('[SW] Update check failed:', err);
	}
}

/** Skip waiting and activate new SW */
export function activateNewSW(): void {
	const waiting = registration?.waiting;
	if (waiting) {
		waiting.postMessage({ type: 'SKIP_WAITING' });
	}
}

/** Send auth token to SW */
export function sendTokenToSW(): void {
	const controller = navigator.serviceWorker.controller;
	if (!controller) return;

	const token = getToken();
	controller.postMessage({
		type: 'SET_TOKEN',
		payload: { token },
	});
}

/** Send message to SW to start sync */
export function startSync(): void {
	const controller = navigator.serviceWorker.controller;
	if (!controller) return;

	controller.postMessage({ type: 'START_SYNC' });
}

/** Send message to SW to stop sync */
export function stopSync(): void {
	const controller = navigator.serviceWorker.controller;
	if (!controller) return;

	controller.postMessage({ type: 'STOP_SYNC' });
}

// Event handlers
type SWUpdateHandler = () => void;
type SyncBlockHandler = (data: {
	number: number;
	hash: string;
	timestamp: number;
	txCount: number;
}) => void;
type SyncResetHandler = (data: { head: number }) => void;
type SyncErrorHandler = (data: unknown) => void;

let onUpdateHandler: SWUpdateHandler | null = null;
let onBlockHandler: SyncBlockHandler | null = null;
let onResetHandler: SyncResetHandler | null = null;
let onErrorHandler: SyncErrorHandler | null = null;

/** Set handler for SW update available */
export function onUpdate(handler: SWUpdateHandler): void {
	onUpdateHandler = handler;
}

/** Set handler for new block synced */
export function onBlock(handler: SyncBlockHandler): void {
	onBlockHandler = handler;
}

/** Set handler for sync reset */
export function onReset(handler: SyncResetHandler): void {
	onResetHandler = handler;
}

/** Set handler for sync error */
export function onError(handler: SyncErrorHandler): void {
	onErrorHandler = handler;
}

/** Internal: notify of SW update */
function onSWUpdate(): void {
	onUpdateHandler?.();
}

/** Handle messages from SW */
function handleSWMessage(event: MessageEvent): void {
	const { type, payload } = event.data ?? {};

	switch (type) {
		case 'GET_TOKEN':
			// SW requesting token
			if (event.ports[0]) {
				event.ports[0].postMessage({ token: getToken() });
			}
			break;

		case 'REFRESH_TOKEN':
			// SW requesting token refresh
			if (event.ports[0]) {
				const port = event.ports[0];
				refreshToken()
					.then((token) => port.postMessage({ token }))
					.catch(() => port.postMessage({ token: null }));
			}
			break;

		case 'SYNC_BLOCK':
			onBlockHandler?.(payload);
			break;

		case 'SYNC_RESET':
			onResetHandler?.(payload);
			break;

		case 'SYNC_ERROR':
			onErrorHandler?.(payload);
			break;
	}
}

/** Get current registration */
export function getRegistration(): ServiceWorkerRegistration | null {
	return registration;
}

/** Check if SW is controlling the page */
export function isControlled(): boolean {
	return !!navigator.serviceWorker.controller;
}

/** Get the active SW state */
export function getState(): string {
	return registration?.active?.state ?? 'none';
}

/** Request source map bundles from SW (compiles if needed). */
export async function requestSourceMapBundles(
	request: SourceMapRequest
): Promise<SourceMapBundle[]> {
	const controller = navigator.serviceWorker.controller;
	if (!controller) return [];

	return new Promise((resolve) => {
		const channel = new MessageChannel();
		const timeout = setTimeout(() => resolve([]), 20000);

		channel.port1.onmessage = (event) => {
			clearTimeout(timeout);
			const response = event.data as SourceMapResponse;
			resolve(response?.bundles ?? []);
		};

		controller.postMessage({ type: 'COMPILE_SOURCEMAPS', payload: request }, [channel.port2]);
	});
}
