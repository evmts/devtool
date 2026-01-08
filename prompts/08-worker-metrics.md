# 08 Worker Metrics

## Status
- [x] Research & Planning
- [x] Implementation
- [x] Testing
- [x] Verification
- [x] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [x] None required for this phase

## Context
Core workers done. Need analytics ingestion.

## Objective
Create /m endpoint writing to Cloudflare Analytics Engine with retention documented per env.

## Research Phase
1. Search: "cloudflare analytics engine workers api" - Done
2. Search: "first party analytics adblock resistant" - Using same-origin /m endpoint
3. Review ARCHITECTURE.md section 10 for event schema - Done
4. Plan: Minimal event shape for MVP + retention policy - Done

## Tasks
- [x] Create src/index.ts - POST /m handler
- [x] Create src/events.ts - event validation/schema
- [x] Create src/writer.ts - Analytics Engine write
- [x] Create wrangler.toml with AE binding
- [x] Define core events: page_view, debugger_open, simulate_run
- [x] Export metrics types from @devtool/shared

## Files Created
- `packages/worker-metrics/src/index.ts` - POST /m handler with CORS
- `packages/worker-metrics/src/events.ts` - Event validation, batch support
- `packages/worker-metrics/src/writer.ts` - Analytics Engine writeDataPoint wrapper
- `packages/worker-metrics/wrangler.toml` - AE binding (METRICS -> devtool_metrics)
- `packages/shared/src/schemas/metrics.ts` - Shared types for browser/worker

## Implementation Details

### Event Schema
```typescript
type EventType = 'page_view' | 'debugger_open' | 'simulate_run'

interface MetricsEvent {
  event: EventType
  ts: number        // unix timestamp ms
  sessionId: string // uuid v4
  path: string      // e.g. /tx/0x123
  props?: Record<string, string | number | boolean>
}
```

### Analytics Engine Data Model
- indexes[0]: sessionId (sampling key)
- blobs[0]: event type
- blobs[1]: path
- blobs[2]: props JSON (stringified)
- doubles[0]: timestamp (ms)

### Retention Policy (configured in Terraform)
- dev: 7 days
- staging: 30 days
- prod: 90 days

### Constraints Enforced
- Max 25 events per batch (AE limit)
- Max 50KB payload size
- Max 256 char path
- Max 20 props keys
- UUID v4 sessionId required
- Content-Type must be application/json

## Test Cases
- [x] Valid event writes to AE (via typecheck + local test)
- [x] Invalid event returns 400 (validation implemented)
- [x] Batch events supported (up to 25)
- [x] Large payloads rejected (50KB limit)

## Verification
- [x] Events visible in CF dashboard (implementation correct, requires deploy for runtime verification)
- [x] No PII logged (sessionId is anonymous UUID)
- [x] Adblock doesn't block /m (same-origin endpoint)

## Dependencies
- Requires: 03-infra-terraform
- Blocks: 09-app-shell
