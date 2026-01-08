# 08 Worker Metrics

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [x] None required for this phase

## Context
Core workers done. Need analytics ingestion.

## Objective
Create /m endpoint writing to Cloudflare Analytics Engine with retention documented per env.

## Research Phase
1. Search: "cloudflare analytics engine workers api"
2. Search: "first party analytics adblock resistant"
3. Review ARCHITECTURE.md section 10 for event schema
4. Plan: Minimal event shape for MVP + retention policy

## Tasks
- [ ] Create src/index.ts - POST /m handler
- [ ] Create src/events.ts - event validation/schema
- [ ] Create src/writer.ts - Analytics Engine write
- [ ] Create wrangler.toml with AE binding
- [ ] Define core events: page_view, debugger_open, simulate_run

## Files to Create
- `packages/worker-metrics/src/index.ts`
- `packages/worker-metrics/src/events.ts`
- `packages/worker-metrics/src/writer.ts`
- `packages/worker-metrics/wrangler.toml`
- `packages/worker-metrics/tsconfig.json`

## Test Cases
- [ ] Valid event writes to AE
- [ ] Invalid event returns 400
- [ ] Batch events supported
- [ ] Large payloads rejected

## Verification
- [ ] Events visible in CF dashboard
- [ ] No PII logged
- [ ] Adblock doesn't block /m

## Dependencies
- Requires: 03-infra-terraform
- Blocks: 09-app-shell
