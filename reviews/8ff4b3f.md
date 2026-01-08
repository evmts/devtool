# Review: 8ff4b3f

**Commit:** 8ff4b3f3948ed507362f7ad1962bfea1db910fb4
**Message:** fix(app): implement auth token bootstrap and refresh endpoint
**Date:** 2026-01-08 12:54:37 UTC

## Feedback

Security concerns:

- `AUTH_SECRET` falls back to `'dev-secret-change-me'` in both `packages/app/src/layouts/AppLayout.astro` and `packages/app/src/pages/api/auth/refresh.ts`. In production this would mint valid tokens with a known secret. Fail hard if missing (return 500) and avoid defaulting to a static secret.
- `/api/auth/refresh` mints a new token for any caller with no authentication or session binding. This lets anyone obtain valid tokens. Require an authenticated session (cookie/HMAC) and bind `sub` to that session.
- Allowing GET on the refresh endpoint makes it CSRF- and prefetch-prone, and tokens can leak via logs, caches, or Referer. Keep it POST-only and require CSRF protection.
