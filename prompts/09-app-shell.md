# 09 App Shell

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
All workers ready. Build Astro app shell with Cloudflare Workers SSR.

## Objective
Astro SPA with Solid.js, routing, auth bootstrap, basic layout, and PWA manifest scoped to `/app/` (SW scope `/`).

## Research Phase
1. Search: "astro cloudflare workers adapter 2024"
2. Search: "astro solid.js integration"
3. Search: "astro spa mode client router"
4. Review DESIGN.md section 2 for layout
5. Plan: Auth token injection strategy

## Tasks
- [ ] Initialize Astro with CF adapter
- [ ] Add Solid.js integration
- [ ] Create layouts/AppLayout.astro - sidebar + topbar
- [ ] Create pages/app/index.astro - dashboard route
- [ ] Create components/Sidebar.tsx
- [ ] Create components/TopBar.tsx
- [ ] Create lib/auth.ts - token from bootstrap
- [ ] Create wrangler.toml for app worker
- [ ] Add manifest.json for PWA (scope + start_url `/app/`)
- [ ] Register root service worker (`/sw.js`) for offline across site

## Files to Create
- `packages/app/astro.config.mjs`
- `packages/app/src/layouts/AppLayout.astro`
- `packages/app/src/pages/app/index.astro`
- `packages/app/src/components/Sidebar.tsx`
- `packages/app/src/components/TopBar.tsx`
- `packages/app/src/lib/auth.ts`
- `packages/app/public/manifest.json`
- `packages/app/wrangler.toml`
- `packages/app/tsconfig.json`
- `packages/app/package.json`

## Test Cases
- [ ] App loads at /app
- [ ] Navigation works client-side
- [ ] Auth token available in client
- [ ] Layout renders correctly

## Verification
- [ ] PWA installable
- [ ] SSR works in CF Worker
- [ ] Client hydration works

## Dependencies
- Requires: 04-08 workers
- Blocks: 10-app-service-worker, 11-app-explorer
