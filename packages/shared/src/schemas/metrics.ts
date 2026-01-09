/**
 * Metrics event types for analytics ingestion.
 * Used by browser app to send events and metrics worker to receive them.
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

// Response from POST /m
export interface MetricsResponse {
	ok: boolean;
	count?: number;
	error?: string;
}
