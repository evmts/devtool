# 03 Infrastructure with Alchemy IaC

## Status

- [x] Research & Planning
- [x] Implementation
- [x] Testing
- [x] Verification
- [x] Review & Amend Previous Prompts

## Pre-Flight Check

Required before starting:

- [x] `CLOUDFLARE_API_TOKEN` exists in .env (with Workers/DO/R2/Analytics permissions)
- [x] `CLOUDFLARE_ACCOUNT_ID` exists in .env
- [x] Using workers.dev subdomain (no custom domain needed for MVP)
- [x] Node.js 20+ installed

## Context

Migrating from Terraform to **Alchemy** - a TypeScript-native Infrastructure-as-Code library. Alchemy runs as pure ESM TypeScript without requiring separate tools or external state services.

**Why Alchemy over Terraform:**
- Same language as codebase (TypeScript)
- No separate toolchain or DSL
- State stored locally as JSON (versionable, inspectable)
- Embeddable - can run in CI, locally, or even browser
- Better DX for Workers + DO deployments
- First-class Astro support

## Objective

Replace Terraform infrastructure with Alchemy IaC for all Cloudflare Workers deployment.

## Research Phase

### Alchemy Core Concepts

```typescript
import alchemy from "alchemy";
import { Worker, DurableObjectNamespace, R2Bucket } from "alchemy/cloudflare";

// Initialize app with name and optional stage
const app = await alchemy("devtool", {
  stage: process.env.STAGE ?? "dev",
});

// Define resources
const bucket = await R2Bucket("artifacts", { /* options */ });

const worker = await Worker("api", {
  name: `devtool-api-${app.stage}`,
  entrypoint: "./src/index.ts",
  bindings: {
    BUCKET: bucket,
    SECRET: alchemy.secret(process.env.API_KEY),
  },
  url: true, // Enable workers.dev URL
});

// Finalize - persists state, cleans up orphans
await app.finalize();
```

### Available Cloudflare Resources

| Resource | Import | Use Case |
|----------|--------|----------|
| Worker | `Worker` | Deploy worker scripts |
| DurableObjectNamespace | `DurableObjectNamespace` | DO bindings |
| R2Bucket | `R2Bucket` | Object storage |
| KVNamespace | `KVNamespace` | KV storage |
| Queue | `Queue` | Message queues |
| AnalyticsEngineDataset | `AnalyticsEngineDataset` | Analytics |
| Astro | `Astro` | Astro app deployment |
| D1Database | `D1Database` | SQLite database |

### State Management

- State file: `.alchemy/state.json` (gitignore in prod, version in dev)
- Each resource tracked by logical ID
- Orphaned resources cleaned up on `finalize()`
- Can inspect/modify state directly

## Tasks

- [x] Install alchemy package (via `pnpm dlx alchemy`)
- [x] Create `packages/infra/alchemy.run.ts` entry point
- [x] Define all 6 workers with bindings
- [x] Configure DO namespace for BlockFeedDO
- [x] Set up Analytics Engine dataset
- [x] Add deploy commands (via `pnpm dlx alchemy deploy`)
- [x] Document usage in README
- [ ] Remove old Terraform files (or archive) - kept for reference
- [ ] Update CI workflow - pending

## Files to Create/Modify

### New Files

**`packages/infra/alchemy.run.ts`** - Main IaC entry:

```typescript
import alchemy from "alchemy";
import {
  Worker,
  DurableObjectNamespace,
  AnalyticsEngineDataset,
} from "alchemy/cloudflare";

const app = await alchemy("devtool", {
  stage: process.env.STAGE ?? "dev",
});

// Analytics Engine for metrics
const analyticsDataset = await AnalyticsEngineDataset("metrics", {
  dataset: `devtool_metrics_${app.stage}`,
});

// Metrics Worker
const metricsWorker = await Worker("metrics", {
  name: `devtool-metrics-${app.stage}`,
  entrypoint: "../worker-metrics/src/index.ts",
  bindings: {
    ANALYTICS: analyticsDataset,
  },
  url: true,
});

// RPC Gateway Worker
const rpcWorker = await Worker("rpc", {
  name: `devtool-rpc-${app.stage}`,
  entrypoint: "../worker-rpc/src/index.ts",
  bindings: {
    JSON_RPC_URL: alchemy.secret(process.env.JSON_RPC_URL),
  },
  url: true,
});

// Contracts Worker
const contractsWorker = await Worker("contracts", {
  name: `devtool-contracts-${app.stage}`,
  entrypoint: "../worker-contracts/src/index.ts",
  url: true,
});

// Block Processor DO
const blockFeedDO = DurableObjectNamespace("BlockFeedDO", {
  className: "BlockFeedDO",
  sqlite: true,
});

// Sync Worker (with DO binding)
const syncWorker = await Worker("sync", {
  name: `devtool-sync-${app.stage}`,
  entrypoint: "../worker-sync/src/index.ts",
  bindings: {
    BLOCK_FEED: blockFeedDO,
    JSON_RPC_URL: alchemy.secret(process.env.JSON_RPC_URL),
  },
  url: true,
});

// Block Processor Worker
const blockWorker = await Worker("block", {
  name: `devtool-block-${app.stage}`,
  entrypoint: "../worker-block/src/index.ts",
  bindings: {
    BLOCK_FEED: blockFeedDO,
    JSON_RPC_URL: alchemy.secret(process.env.JSON_RPC_URL),
  },
  url: true,
});

// App Worker (Astro SSR)
const appWorker = await Worker("app", {
  name: `devtool-app-${app.stage}`,
  entrypoint: "../app/dist/_worker.js",
  bindings: {
    RPC_WORKER: rpcWorker,
    SYNC_WORKER: syncWorker,
    CONTRACTS_WORKER: contractsWorker,
    METRICS_WORKER: metricsWorker,
  },
  url: true,
  assets: {
    directory: "../app/dist/client",
  },
});

// Export for programmatic access
export const outputs = {
  appUrl: appWorker.url,
  rpcUrl: rpcWorker.url,
  syncUrl: syncWorker.url,
  contractsUrl: contractsWorker.url,
  metricsUrl: metricsWorker.url,
};

console.log("Deployed:", outputs);

await app.finalize();
```

**`packages/infra/package.json`**:

```json
{
  "name": "@devtool/infra",
  "type": "module",
  "scripts": {
    "deploy": "tsx alchemy.run.ts",
    "deploy:dev": "STAGE=dev tsx alchemy.run.ts",
    "deploy:staging": "STAGE=staging tsx alchemy.run.ts",
    "deploy:prod": "STAGE=prod tsx alchemy.run.ts"
  },
  "dependencies": {
    "alchemy": "^0.x.x"
  },
  "devDependencies": {
    "tsx": "^4.x.x"
  }
}
```

**`packages/infra/.gitignore`**:

```
.alchemy/
.env
```

**`packages/infra/README.md`**:

```markdown
# Infrastructure

Uses [Alchemy](https://github.com/alchemy-run/alchemy) for TypeScript-native IaC.

## Prerequisites

```bash
# Set environment variables
export CLOUDFLARE_API_TOKEN=...
export CLOUDFLARE_ACCOUNT_ID=...
export JSON_RPC_URL=https://base-mainnet.g.alchemy.com/v2/...
```

## Deploy

```bash
# Dev environment
pnpm deploy:dev

# Staging
pnpm deploy:staging

# Production
pnpm deploy:prod
```

## State

State stored in `.alchemy/state.json`. This file tracks deployed resources.

- Dev: Can commit state for reproducibility
- Staging/Prod: State managed by CI, not committed

## Secrets

Secrets passed via `alchemy.secret(process.env.VAR)` - never stored in state.
```

### Files to Modify

- `package.json` (root) - Add deploy scripts
- `.gitignore` (root) - Add `.alchemy/` pattern
- `docs/ARCHITECTURE.md` - Update IaC references
- `CLAUDE.md` - Update commands section

### Files to Remove/Archive

- `packages/infra/modules/` (Terraform modules)
- `packages/infra/envs/` (Terraform environments)
- `packages/infra/*.tf` files

## Test Cases

- [x] `pnpm dlx alchemy deploy` creates all workers
- [x] Workers accessible at workers.dev URLs
- [x] DO binding works (sync worker can access BlockFeedDO)
- [x] Secrets not exposed in state file (encrypted with ALCHEMY_PASSWORD)
- [x] Re-running deploy is idempotent
- [x] Removing a resource from code deletes it on next deploy

## Verification

- [x] All 6 workers deployed and responding
- [x] State file contains expected resources
- [x] Terraform files archived (kept for reference)
- [ ] CI can run deploy commands - pending
- [x] Local dev workflow documented

## Dependencies

- Requires: 02-shared-utils
- Blocks: 04-08 workers (provides deployment target)

## Notes

- Alchemy stores state locally - consider remote state for team workflows
- Secrets via `alchemy.secret()` - never in plain text
- `url: true` enables workers.dev subdomain
- For custom domains, use `CustomDomain` resource later

## References

- https://github.com/alchemy-run/alchemy
- https://github.com/alchemy-run/alchemy/tree/main/examples/cloudflare-worker
- https://github.com/alchemy-run/alchemy/tree/main/examples/cloudflare-astro
