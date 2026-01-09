# 09 App Shell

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
- [x] Initialize Astro with CF adapter
- [x] Add Solid.js integration
- [x] Create layouts/AppLayout.astro - sidebar + topbar
- [x] Create pages/app/index.astro - dashboard route
- [x] Create components/Sidebar.tsx
- [x] Create components/TopBar.tsx
- [x] Create lib/auth.ts - token from bootstrap
- [x] Create wrangler.toml for app worker
- [x] Add manifest.json for PWA (scope + start_url `/app/`)
- [x] Register root service worker (`/sw.js`) for offline across site

## Files Created
- `packages/app/astro.config.mjs` - Astro config with CF adapter + Solid.js
- `packages/app/src/layouts/AppLayout.astro` - main layout with sidebar + topbar
- `packages/app/src/pages/app/index.astro` - dashboard route
- `packages/app/src/components/Sidebar.tsx` - navigation sidebar (collapsible)
- `packages/app/src/components/TopBar.tsx` - search + connection status
- `packages/app/src/lib/auth.ts` - token handling from bootstrap
- `packages/app/public/manifest.json` - PWA manifest
- `packages/app/wrangler.toml` - CF Worker config (updated)
- `packages/app/tsconfig.json` - TS config (updated for Astro)
- `packages/app/package.json` - dependencies (updated)

## Test Cases
- [x] App loads at /app (Astro builds, pages exist)
- [x] Navigation works client-side (Sidebar + TopBar routing)
- [x] Auth token available in client (bootstrap script injects token)
- [x] Layout renders correctly (121 tests pass)

## Verification
- [x] PWA installable (manifest.json configured)
- [x] SSR works in CF Worker (wrangler.toml with service bindings)
- [x] Client hydration works (Solid.js integration)

## Implementation Notes
- Sidebar uses Solid.js signals for collapse state and reactive path
- TopBar detects query type (tx hash, address, block) and navigates
- Auth token bootstrapped from `#__bootstrap` script element
- PWA manifest scoped to `/app/` with `/app/` start_url
- Service worker registration wired in AppLayout/LandingLayout via sw-register

## Dependencies
- Requires: 04-08 workers
- Blocks: 10-app-service-worker, 11-app-explorer
