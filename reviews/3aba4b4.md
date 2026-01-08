# Review: 3aba4b4

**Commit:** 3aba4b44b2579a244cf2804a38cc0777898ae265
**Message:** fix(app): add service worker build and registration
**Date:** 2026-01-08 13:00:56 UTC

## Feedback

- `packages/app/src/layouts/AppLayout.astro`: `build:sw` outputs `--format=esm`, but SW registration typically defaults to classic; if `registerSW` doesn’t pass `{ type: "module" }`, registration will fail in Chrome/Safari. Either register with module type or output an IIFE/esm-compatible `registerSW`.
- `packages/app/package.json`: `dev` runs `build:sw` once; changes to `src/sw/index.ts` won’t rebuild during `astro dev`. Consider a watch mode (or a dev script for SW) to avoid stale SWs.
