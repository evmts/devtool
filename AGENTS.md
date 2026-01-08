# Agent Guidance

Instructions for LLM agents working on this codebase.

## Required Reading

Before implementing features, read these LLM-optimized docs:

- **Tevm**: https://tevm.sh/llms.txt
- **Voltaire**: https://voltaire.tevm.sh/llms.txt

These docs explain API patterns, types, and conventions to follow.

## Project Context

This is a Base-first block explorer with Tenderly-class debugging. Key concepts:

- **Local-first**: Browser runs like a Base node via Tevm
- **Cloudflare Workers**: Backend infrastructure (no Pages)
- **EIP-4337**: Smart accounts are first-class entities
- **Epoch-based caching**: Coarse invalidation per-address

## Codebase Structure

```
packages/
  app/           # Astro + Solid.js frontend
  shared/        # Types, schemas, utilities
  worker-rpc/    # JSON-RPC gateway
  worker-sync/   # Block sync + long-poll
  worker-block/  # Block processor
  worker-contracts/  # ABI/source fetching
  worker-metrics/    # Analytics
  infra/         # Terraform IaC
  e2e/           # Playwright tests
```

## Key Patterns

### Types
- Use branded types from `@devtool/shared` (Address, Hash, Hex)
- Never use `any` - all schemas have proper types
- Prefer Zod schemas for runtime validation

### Caching
- Browser: Service Worker with epoch-aware keys
- Edge: Cloudflare Cache API
- Cache key format: `rpc|{chainId}|{method}|{paramsHash}|{epoch}`

### Auth
- HMAC-SHA256 tokens with 15min TTL
- Token refresh handled by Service Worker
- All worker endpoints require valid token

### Sync
- Long-poll `/sync/blocks?cursor=N`
- Write-sets track modified addresses per block
- 256-block journal retention

### Tevm Execution
- Web Worker for browser execution
- Produces: call trace, step trace, events, state diff
- Use existing ExecutionResult schema

## Code Style

- One responsibility per file
- Flat folder structures
- No unnecessary abstractions
- Graceful degradation over throwing
- E2E tests with Playwright (real RPC, pinned tx hashes)

## Git Workflow

1. Make smallest atomic commits
2. Use emoji prefix: `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`
3. Add git note with prompt reference
4. Address Codex review feedback immediately
5. Delete review files after addressing

## Commands

```bash
pnpm install    # Install deps
pnpm dev        # Dev server
pnpm typecheck  # TypeScript
pnpm lint       # Biome
pnpm test       # Vitest
pnpm test:e2e   # Playwright
```

## Common Tasks

### Adding a new worker endpoint
1. Add route in worker's index.ts
2. Add types to @devtool/shared if needed
3. Add tests
4. Update Terraform if new binding needed

### Adding a new page
1. Create Astro page in pages/app/
2. Create Solid.js components in components/
3. Use existing UI patterns from similar pages
4. Add to navigation if needed

### Adding Tevm functionality
1. Add to workers/tevm.worker.ts
2. Export via workers/tevm-api.ts
3. Wrap in lib/tevm.ts for main thread
4. Follow ExecutionResult schema
