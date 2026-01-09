/**
 * Analytics Engine writer.
 * Writes MetricsEvent[] to Cloudflare Analytics Engine.
 */

import type { MetricsEvent } from './events.js';

/**
 * Analytics Engine binding interface.
 * See: https://developers.cloudflare.com/analytics/analytics-engine/
 */
export interface AnalyticsEngineDataset {
	writeDataPoint(event: {
		blobs?: string[];
		doubles?: number[];
		indexes?: string[];
	}): void;
}

/**
 * Writes a batch of events to Analytics Engine.
 *
 * Data model mapping:
 * - indexes[0]: sessionId (sampling key)
 * - blobs[0]: event type
 * - blobs[1]: path
 * - blobs[2]: props JSON (stringified)
 * - doubles[0]: timestamp (ms)
 *
 * Note: writeDataPoint returns immediately, no await needed.
 * Analytics Engine handles background writes.
 */
export function writeEvents(dataset: AnalyticsEngineDataset, events: MetricsEvent[]): void {
	for (const event of events) {
		dataset.writeDataPoint({
			indexes: [event.sessionId],
			blobs: [event.event, event.path, event.props ? JSON.stringify(event.props) : ''],
			doubles: [event.ts],
		});
	}
}
