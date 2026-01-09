# Review: ed6cabf

**Commit:** ed6cabfc6e78676597183e0f7d11b70769c0d2ba
**Message:** 🧪 test(e2e): improve explorer test reliability
**Date:** 2026-01-09 01:20:30 UTC

## Feedback

- `packages/e2e/playwright.config.ts`: baseURL set to `http://localhost:4322`, but the commit message and note say Astro dev server port 4321. If Astro runs on 4321, this will break all tests. Please align the port.  
- `packages/e2e/tests/explorer.spec.ts`: the “latest label shows processed head” test no longer asserts a latest label; it now only checks for a block link. Either update the test name/intent or add a label-specific assertion to avoid false positives.
