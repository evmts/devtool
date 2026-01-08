# Review: f5bf53e

**Commit:** f5bf53e1a80407ae8af425346247f5606b7394af
**Message:** feat(app): add TopBar with search + connection status
**Date:** 2026-01-08 10:10:21 UTC

## Feedback

The search handler drops `0x` inputs that aren’t exactly 42 or 66 chars; it neither navigates nor falls back to `/app/search`, so users get a no‑op on partial/invalid hex. Consider routing those to the fallback search or showing a validation error. File: `packages/app/src/components/TopBar.tsx`.
