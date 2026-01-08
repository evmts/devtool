# Review: cdd3a7b

**Commit:** cdd3a7ba18e784308b981ea9aae6af6b6fa46846
**Message:** fix(app): address codex review - bigint precision + browser guard
**Date:** 2026-01-08 10:43:02 UTC

## Feedback

`formatEth` throws when `decimals` is `0`: `'<0.' + '0'.repeat(decimals - 1) + '1'` calls `repeat(-1)` and crashes. Guard `decimals <= 0` (return `whole.toString()` or `'0'`) before building the `<0.x` string.
