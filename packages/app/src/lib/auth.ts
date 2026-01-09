/**
 * Auth token handling for RPC gateway
 *
 * Token is bootstrapped from server on initial page load.
 * Short-lived tokens require refresh before expiry.
 */

interface AuthToken {
	token: string;
	expiresAt: number;
}

let cachedToken: AuthToken | null = null;

const TOKEN_REFRESH_BUFFER_MS = 60_000; // Refresh 1min before expiry

/**
 * Read raw token from bootstrap script (without expiry check)
 */
function getBootstrapToken(): string | null {
	if (typeof document === 'undefined') return null;
	const bootstrap = document.getElementById('__bootstrap');
	if (!bootstrap?.textContent) return null;
	try {
		const data = JSON.parse(bootstrap.textContent);
		return data.token || null;
	} catch {
		return null;
	}
}

/**
 * Get auth token from bootstrap data or fetch new one
 */
export function getToken(): string | null {
	if (cachedToken && cachedToken.expiresAt > Date.now() + TOKEN_REFRESH_BUFFER_MS) {
		return cachedToken.token;
	}

	// Try to read from bootstrap data in DOM
	if (typeof document !== 'undefined') {
		const bootstrap = document.getElementById('__bootstrap');
		if (bootstrap?.textContent) {
			try {
				const data = JSON.parse(bootstrap.textContent);
				const expiresAt = Number(data.expiresAt);
				if (data.token && Number.isFinite(expiresAt)) {
					// Validate expiry before caching
					if (expiresAt > Date.now() + TOKEN_REFRESH_BUFFER_MS) {
						cachedToken = { token: data.token, expiresAt };
						return cachedToken.token;
					}
				}
			} catch {
				// Ignore parse errors
			}
		}
	}

	return null;
}

/**
 * Set auth token (e.g., after refresh)
 */
export function setToken(token: string, expiresAt: number): void {
	cachedToken = { token, expiresAt };
}

/**
 * Clear cached token (e.g., on logout or error)
 */
export function clearToken(): void {
	cachedToken = null;
}

/**
 * Check if token needs refresh
 */
export function tokenNeedsRefresh(): boolean {
	if (!cachedToken) return true;
	return cachedToken.expiresAt <= Date.now() + TOKEN_REFRESH_BUFFER_MS;
}

/**
 * Refresh token from server
 */
export async function refreshToken(): Promise<string | null> {
	try {
		// Get existing token (even if expired) to send for refresh
		const existingToken = cachedToken?.token || getBootstrapToken();
		const headers: Record<string, string> = {};
		if (existingToken) {
			headers['Authorization'] = `Bearer ${existingToken}`;
		}

		const res = await fetch('/api/auth/refresh', {
			method: 'POST',
			credentials: 'same-origin',
			headers,
		});

		if (!res.ok) {
			clearToken();
			return null;
		}

		const data = await res.json();
		if (data.token && data.expiresAt) {
			setToken(data.token, data.expiresAt);
			return data.token;
		}

		return null;
	} catch {
		return null;
	}
}

/**
 * Get valid token, refreshing if needed
 */
export async function getValidToken(): Promise<string | null> {
	const token = getToken();
	if (token && !tokenNeedsRefresh()) {
		return token;
	}

	return refreshToken();
}
