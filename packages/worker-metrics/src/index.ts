/**
 * Metrics worker - POST /m endpoint for analytics ingestion.
 * Writes to Cloudflare Analytics Engine (adblock-resistant first-party analytics).
 *
 * Retention: configured per env (dev: 7d, staging: 30d, prod: 90d)
 */

import { parseAndValidate } from './events.js';
import { type AnalyticsEngineDataset, writeEvents } from './writer.js';

export interface Env {
	METRICS: AnalyticsEngineDataset;
}

// CORS headers for cross-origin requests from app
const CORS_HEADERS = {
	'Access-Control-Allow-Origin': '*', // TODO: restrict to app origin in prod
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
	'Access-Control-Allow-Headers': 'Content-Type',
	'Access-Control-Max-Age': '86400',
};

export default {
	async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
		const url = new URL(request.url);

		// Only handle /m endpoint
		if (url.pathname !== '/m') {
			return new Response('Not Found', { status: 404 });
		}

		// Handle CORS preflight
		if (request.method === 'OPTIONS') {
			return new Response(null, { status: 204, headers: CORS_HEADERS });
		}

		// Only POST allowed
		if (request.method !== 'POST') {
			return new Response('Method Not Allowed', {
				status: 405,
				headers: { ...CORS_HEADERS, Allow: 'POST, OPTIONS' },
			});
		}

		// Parse and validate
		const result = await parseAndValidate(request);

		if (!result.valid) {
			return new Response(JSON.stringify({ error: result.error }), {
				status: 400,
				headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
			});
		}

		// Write to Analytics Engine (fire-and-forget, no await needed)
		writeEvents(env.METRICS, result.events);

		return new Response(JSON.stringify({ ok: true, count: result.events.length }), {
			status: 200,
			headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
		});
	},
};
