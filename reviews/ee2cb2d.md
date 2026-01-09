# Review: ee2cb2d

**Commit:** ee2cb2d038b960c28cca71bcf8b2f632aa721142
**Message:** feat(api): replace mock data with real RPC calls in blocks endpoint
**Date:** 2026-01-09 04:21:41 UTC

## Feedback

- Bug: `direction=prev` with no cursor starts at latest and then fetches `latest + i`, which is beyond head and returns mostly `null` blocks, shrinking the page and wasting RPC calls. Clamp upper bound to `latestBlock` or invert the fetch direction for the initial load.
