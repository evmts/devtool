# Review: e318aed

**Commit:** e318aed87adad59909881116b1a044292d02f76a
**Message:** feat(sw): add main service worker entry
**Date:** 2026-01-08 10:25:28 UTC

## Feedback

- Security/cache correctness: `cacheRpcResponse(request, response)` and `getCachedRpcResponse(request)` use the original request without the `Authorization` or `X-Tevm-Epoch` headers you add for the fetch. That means authenticated or epoch-specific RPC responses can be cached and served across users/epochs. Build a new `Request` that includes those headers for both fetch+cache, or skip caching when auth/epoch is present. File: `packages/app/src/sw/index.ts`
- Reliability: `getAuthTokenFromClients()`/`requestTokenRefresh()` only query the first window client, so a non-auth tab can cause you to miss a valid token and trigger extra 401s. Consider querying all clients and using the first non-null token. File: `packages/app/src/sw/index.ts`
