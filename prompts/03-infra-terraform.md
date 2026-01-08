# 03 Infrastructure Terraform

## Status

- [x] Research & Planning
- [x] Implementation
- [x] Testing
- [x] Verification
- [x] Review & Amend Previous Prompts

## Pre-Flight Check

Required before starting:

- [x] `CLOUDFLARE_API_KEY` exists in .env
- [x] `CLOUDFLARE_ACCOUNT_ID` exists in .env
- [x] Using workers.dev subdomain (no custom domain needed)

## Context

Shared code ready. Terraform modules created for Cloudflare Workers infrastructure.

## Completed

### Research Findings

- Cloudflare Terraform Provider v5.x uses attribute-based bindings (not blocks)
- DO migrations have known issues - recommend Wrangler for actual deployment
- Analytics Engine datasets created implicitly on first write

### Files Created

**Modules:**

- `packages/infra/modules/worker/main.tf` - Generic worker module
- `packages/infra/modules/worker/variables.tf` - Worker variables
- `packages/infra/modules/worker/outputs.tf` - Worker outputs
- `packages/infra/modules/durable-object/main.tf` - DO binding config
- `packages/infra/modules/durable-object/variables.tf` - DO variables
- `packages/infra/modules/durable-object/outputs.tf` - DO outputs
- `packages/infra/modules/analytics/main.tf` - Analytics Engine binding
- `packages/infra/modules/analytics/variables.tf` - Analytics variables
- `packages/infra/modules/analytics/outputs.tf` - Analytics outputs

**Environments:**

- `packages/infra/envs/dev/main.tf` - Dev environment
- `packages/infra/envs/dev/variables.tf` - Dev variables
- `packages/infra/envs/dev/outputs.tf` - Dev outputs
- `packages/infra/envs/staging/main.tf` - Staging environment
- `packages/infra/envs/prod/main.tf` - Production environment

**Documentation:**

- `packages/infra/README.md` - Usage documentation

### Workers Defined

1. devtool-app[-env] - Astro SSR
2. devtool-rpc[-env] - JSON-RPC gateway
3. devtool-sync[-env] - Long-poll sync
4. devtool-block[-env] - Block processor (with BlockFeedDO)
5. devtool-contracts[-env] - Contract artifacts
6. devtool-metrics[-env] - Analytics

### Verification

- [x] `terraform init` succeeds in envs/dev
- [x] `terraform validate` passes in all envs
- [x] No secrets in TF state (documented: use `wrangler secret put`)

## Notes

- Secrets NOT in Terraform - inject via `wrangler secret put`
- DO migrations may need Wrangler due to provider bugs
- Workers.dev URLs enabled by default
- Remote backend commented out - enable for staging/prod

## Dependencies

- Requires: 02-shared-utils
- Blocks: 04-08 workers

## Amendments

- We should add a scripts/secrets.ts that automates uploading secrets with wrangler
