# 00 Project Setup

## Status
- [x] Research & Planning
- [x] Implementation
- [x] Testing
- [x] Verification
- [x] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [x] None required for this phase

## Objective
Initialize pnpm monorepo with all package scaffolds, configs, and tooling for Cloudflare Workers-only (no Pages), plus repo docs and git-notes workflow.

## Research Phase
1. Search: "pnpm workspace monorepo 2024 best practices"
2. Search: "biome formatter linter typescript config"
3. Search: "cloudflare workers wrangler.toml monorepo"
4. Define package.json scripts for dev/build/test/deploy
5. Plan tsconfig inheritance strategy

## Tasks
- [x] Create root package.json with pnpm workspaces
- [x] Create pnpm-workspace.yaml
- [x] Create biome.json
- [x] Create root tsconfig.json + tsconfig.base.json
- [x] Update .gitignore
- [x] Create .npmrc
- [x] Scaffold all package dirs with minimal package.json
- [x] Create wrangler.toml templates per worker
- [x] Add `AGENTS.md` with llms.txt guidance (Voltaire + Tevm)
- [x] Add `CONTRIBUTING.md` (small commits + git notes)
- [x] Add git-notes helper script under `tools/scripts/`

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
- [x] `pnpm install` succeeds
- [x] `pnpm typecheck` runs (even if empty)
- [x] `pnpm lint` runs

## Verification
- [x] All packages recognized by pnpm
- [x] No circular deps
- [x] Biome works on all packages

## Dependencies
- Requires: None
- Blocks: 01-shared-types
