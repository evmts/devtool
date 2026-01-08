# 03 Infrastructure Terraform

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [ ] `CLOUDFLARE_API_KEY` exists in .dev.vars or environment
- [ ] `CLOUDFLARE_ACCOUNT_ID` exists in .dev.vars or environment
- [ ] Human input: Cloudflare zone/domain for routing

If any unchecked, STOP and ask user to provide missing items.

## Context
Shared code ready. Need Terraform to provision Cloudflare resources.

## Objective
Create Terraform modules for Cloudflare Workers (no Pages), DOs, Analytics Engine, and R2 buckets with dev/staging/prod envs.

## Research Phase
1. Search: "terraform cloudflare workers provider 2024"
2. Search: "terraform cloudflare durable objects"
3. Search: "terraform cloudflare analytics engine"
4. Plan: Module structure (workers, do, analytics, dns)
5. Review: Secret handling - wrangler secret put vs TF (avoid secrets in TF state)

## Tasks
- [ ] Create modules/worker/main.tf - generic worker module
- [ ] Create modules/durable-object/main.tf - DO namespace
- [ ] Create modules/analytics/main.tf - Analytics Engine dataset
- [ ] Create modules/r2/main.tf - R2 buckets (contract artifacts, sim artifacts)
- [ ] Create envs/dev/main.tf
- [ ] Create envs/staging/main.tf
- [ ] Create envs/prod/main.tf
- [ ] Create variables.tf and outputs.tf for each
- [ ] Document secret injection via CI

## Files to Create
- `packages/infra/modules/worker/main.tf`
- `packages/infra/modules/worker/variables.tf`
- `packages/infra/modules/durable-object/main.tf`
- `packages/infra/modules/analytics/main.tf`
- `packages/infra/modules/r2/main.tf`
- `packages/infra/envs/dev/main.tf`
- `packages/infra/envs/dev/variables.tf`
- `packages/infra/envs/staging/main.tf`
- `packages/infra/envs/prod/main.tf`
- `packages/infra/README.md`

## Test Cases
- [ ] `terraform init` succeeds in each env
- [ ] `terraform plan` shows expected resources
- [ ] No secrets in TF state (use wrangler secret put)

## Verification
- [ ] Dev env deploys to Cloudflare
- [ ] Workers are accessible at routes
- [ ] DO bindings work

## Dependencies
- Requires: 02-shared-utils
- Blocks: 04-08 workers
