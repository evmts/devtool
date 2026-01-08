# 00 Project Setup

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [x] None required for this phase

## Objective
Initialize pnpm monorepo with all package scaffolds, configs, and tooling.

## Research Phase
1. Search: "pnpm workspace monorepo 2024 best practices"
2. Search: "biome formatter linter typescript config"
3. Search: "cloudflare workers wrangler.toml monorepo"
4. Define package.json scripts for dev/build/test/deploy
5. Plan tsconfig inheritance strategy

## Tasks
- [ ] Create root package.json with pnpm workspaces
- [ ] Create pnpm-workspace.yaml
- [ ] Create biome.json
- [ ] Create root tsconfig.json + tsconfig.base.json
- [ ] Update .gitignore
- [ ] Create .npmrc
- [ ] Scaffold all package dirs with minimal package.json
- [ ] Create wrangler.toml templates per worker

## Files to Create
- `pnpm-workspace.yaml`
- `biome.json`
- `tsconfig.json`
- `tsconfig.base.json`
- `.gitignore` (update existing)
- `.npmrc`
- `packages/shared/package.json`
- `packages/app/package.json`
- `packages/worker-rpc/package.json`
- `packages/worker-sync/package.json`
- `packages/worker-block/package.json`
- `packages/worker-contracts/package.json`
- `packages/worker-metrics/package.json`
- `packages/e2e/package.json`
- `packages/infra/package.json`

## Test Cases
- [ ] `pnpm install` succeeds
- [ ] `pnpm typecheck` runs (even if empty)
- [ ] `pnpm lint` runs

## Verification
- [ ] All packages recognized by pnpm
- [ ] No circular deps
- [ ] Biome works on all packages

## Dependencies
- Requires: None
- Blocks: 01-shared-types
