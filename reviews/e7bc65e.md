# Review: e7bc65e

**Commit:** e7bc65e021a426d92c02900b1180266a4b7d077e
**Message:** ♻️ refactor(app): extract TxPageContent to separate component
**Date:** 2026-01-09 01:31:41 UTC

## Feedback

- `TxPageContent` no longer calls `assignCallIds` for trace data; if `TxTrace`/`TraceTree` relies on stable `id`s for selection or rendering, this will break call selection/highlighting or keying. Consider assigning IDs before rendering (e.g., in `fetchTxData` or after load) like the old flow.
- `TxTabs` now receives only `eventCount` and no `stateChangeCount` (previously passed). If the component uses that prop for the “State” badge/count, this is a regression; pass it through or update the component accordingly.
- The previous behavior of selecting a call in `TxOverview` to jump to the trace tab (and selection state in `TxTrace`) was removed. If that UX is still desired, reintroduce the selected call state and `onSelectCall` wiring.
- `TxTabs` used to wrap tab content as children; now content is rendered outside. If `TxTabs` expects children for layout/ARIA relationships, this could break structure. Verify and adjust usage or component API.
