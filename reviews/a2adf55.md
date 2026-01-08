# Review: a2adf55

**Commit:** a2adf555bbd3385194d41f54374b871ae486db0e
**Message:** feat(app): add BlocksTable component
**Date:** 2026-01-08 10:45:01 UTC

## Feedback

- `packages/app/src/components/BlocksTable.tsx`: `load()` does not handle exceptions from `fetchBlocks`. A thrown error will leave `loading` stuck and cause unhandled promise rejections. Wrap the call in `try/catch` (set `error` and `loading`), and consider clearing `blocks` if needed.
- `packages/app/src/components/BlocksTable.tsx`: `setInterval(load, interval)` can overlap requests if a fetch takes longer than the interval, which can pile up network calls and race state updates. Consider gating with an in-flight flag or using `setTimeout` after each completion.
