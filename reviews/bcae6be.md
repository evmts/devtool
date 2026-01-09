# Review: bcae6be

**Commit:** bcae6be203cbf1cc51e81ca492e6bc75b369eadc
**Message:** ✨ feat(app): add simulation debugger page
**Date:** 2026-01-09 01:00:38 UTC

## Feedback

- `packages/app/src/pages/app/sim/[id]/debug.astro:67` calls `createDebuggerState({ kind: "sim", simId })`, but `createDebuggerState` only accepts a `string` tx hash (see `packages/app/src/lib/debugger-state.ts`). This will either fail typechecking or crash at runtime when `debugTransaction` gets a non-hash. Action: add a sim-aware overload/branch in `createDebuggerState` (and the tevm debug path) or pass a real tx hash.
- `packages/app/src/pages/app/sim/[id]/debug.astro:85-88` passes `target` to `DebuggerLayout`, but `DebuggerLayout` requires `txHash` and uses it in `Toolbar`. This will render with `txHash` undefined and likely break UI. Action: either extend `DebuggerLayout`/`Toolbar` to support sim targets or pass a valid `txHash` prop.
- `packages/app/src/pages/app/sim/[id]/debug.astro:68-71` ignores the “sim not found” case (loadSim returns null). The page will still mount the debugger with an invalid state. Action: handle missing sim and show a clear error state (like `/app/sim/[id]` does).
