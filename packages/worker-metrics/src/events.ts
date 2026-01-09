/**
 * Event types and validation for analytics ingestion.
 * Schema: event, ts, sessionId, path, props (kept small)
 */

// Core event types for MVP
export const EVENT_TYPES = ['page_view', 'debugger_open', 'simulate_run'] as const;
export type EventType = (typeof EVENT_TYPES)[number];

// Base event shape all events share
export interface MetricsEvent {
	event: EventType;
	ts: number; // unix timestamp ms
	sessionId: string; // uuid v4
	path: string; // e.g. /tx/0x123
	props?: Record<string, string | number | boolean>; // optional extra props
}

// Batch of events (max 25 per Analytics Engine limit)
export interface MetricsBatch {
	events: MetricsEvent[];
}

// Validation result
export type ValidationResult =
	| { valid: true; events: MetricsEvent[] }
	| { valid: false; error: string };

// UUID v4 regex pattern
const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Max constraints
const MAX_BATCH_SIZE = 25; // Analytics Engine limit per invocation
const MAX_PATH_LENGTH = 256;
const MAX_PROPS_SIZE = 20; // max keys in props
const MAX_PROP_KEY_LENGTH = 64;
const MAX_PROP_VALUE_LENGTH = 256;
const MAX_BODY_SIZE = 50 * 1024; // 50KB max payload

/**
 * Validates a single event object.
 */
function validateEvent(e: unknown, index: number): string | null {
	if (!e || typeof e !== 'object') {
		return `events[${index}]: must be object`;
	}

	const event = e as Record<string, unknown>;

	// event type
	const eventType = event['event'];
	if (typeof eventType !== 'string' || !EVENT_TYPES.includes(eventType as EventType)) {
		return `events[${index}].event: must be one of ${EVENT_TYPES.join(', ')}`;
	}

	// timestamp
	const ts = event['ts'];
	if (typeof ts !== 'number' || !Number.isInteger(ts) || ts <= 0) {
		return `events[${index}].ts: must be positive integer`;
	}

	// sessionId
	const sessionId = event['sessionId'];
	if (typeof sessionId !== 'string' || !UUID_V4_REGEX.test(sessionId)) {
		return `events[${index}].sessionId: must be valid UUID v4`;
	}

	// path
	const path = event['path'];
	if (typeof path !== 'string' || path.length === 0 || path.length > MAX_PATH_LENGTH) {
		return `events[${index}].path: must be non-empty string <= ${MAX_PATH_LENGTH} chars`;
	}

	// props (optional)
	const props = event['props'];
	if (props !== undefined) {
		if (typeof props !== 'object' || props === null || Array.isArray(props)) {
			return `events[${index}].props: must be object`;
		}

		const propsObj = props as Record<string, unknown>;
		const keys = Object.keys(propsObj);

		if (keys.length > MAX_PROPS_SIZE) {
			return `events[${index}].props: max ${MAX_PROPS_SIZE} keys`;
		}

		for (const key of keys) {
			if (key.length > MAX_PROP_KEY_LENGTH) {
				return `events[${index}].props.${key}: key too long (max ${MAX_PROP_KEY_LENGTH})`;
			}

			const val = propsObj[key];
			if (typeof val === 'string') {
				if (val.length > MAX_PROP_VALUE_LENGTH) {
					return `events[${index}].props.${key}: string value too long (max ${MAX_PROP_VALUE_LENGTH})`;
				}
			} else if (typeof val !== 'number' && typeof val !== 'boolean') {
				return `events[${index}].props.${key}: must be string, number, or boolean`;
			}
		}
	}

	return null;
}

/**
 * Validates a batch of events from request body.
 */
export function validateBatch(body: unknown): ValidationResult {
	if (!body || typeof body !== 'object') {
		return { valid: false, error: 'body must be object' };
	}

	const batch = body as Record<string, unknown>;
	const events = batch['events'];

	if (!Array.isArray(events)) {
		return { valid: false, error: 'events must be array' };
	}

	if (events.length === 0) {
		return { valid: false, error: 'events array empty' };
	}

	if (events.length > MAX_BATCH_SIZE) {
		return { valid: false, error: `events array exceeds max ${MAX_BATCH_SIZE}` };
	}

	for (let i = 0; i < events.length; i++) {
		const err = validateEvent(events[i], i);
		if (err) {
			return { valid: false, error: err };
		}
	}

	return { valid: true, events: events as MetricsEvent[] };
}

/**
 * Parses and validates request body.
 * Rejects oversized payloads.
 */
export async function parseAndValidate(request: Request): Promise<ValidationResult> {
	const contentType = request.headers.get('content-type');
	if (!contentType?.includes('application/json')) {
		return { valid: false, error: 'content-type must be application/json' };
	}

	let bodyText: string;
	try {
		bodyText = await request.text();
	} catch {
		return { valid: false, error: 'failed to read request body' };
	}

	// Enforce body size limit regardless of Content-Length header (check actual byte length)
	const bodyBytes = new TextEncoder().encode(bodyText).length;
	if (bodyBytes > MAX_BODY_SIZE) {
		return { valid: false, error: `payload exceeds ${MAX_BODY_SIZE} bytes` };
	}

	let body: unknown;
	try {
		body = JSON.parse(bodyText);
	} catch {
		return { valid: false, error: 'invalid JSON' };
	}

	return validateBatch(body);
}
