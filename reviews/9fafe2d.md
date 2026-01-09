# Review: 9fafe2d

**Commit:** 9fafe2dd476654806823246c3d95741a7ed9a549
**Message:** ✨ feat(app): add /contracts API route for ABI fetching
**Date:** 2026-01-09 02:59:02 UTC

## Feedback

- `packages/app/src/pages/contracts/[chainId]/[address].ts`: `Astro.locals` is referenced but `Astro` isn’t in scope for API routes; this will throw at runtime. Use the route context (`{ locals }`) instead.
- `packages/app/src/pages/contracts/[chainId]/[address].ts`: Auth is effectively optional when `AUTH_SECRET` is set—if no token is provided, the request is allowed. That conflicts with “all worker endpoints require valid token” and weakens security. Require a token when `AUTH_SECRET` is configured.
- `packages/app/src/pages/contracts/[chainId]/[address].ts`: The bytecode check always hits `https://mainnet.base.org` even for `chainId=84532`, so sepolia requests will be validated against the wrong chain. Use chain-specific RPC URLs.
