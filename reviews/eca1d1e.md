# Review: eca1d1e

**Commit:** eca1d1e13068bf5516686f808403c46b65b3b6d7
**Message:** ✨ feat(app): add core UI components for UX polish
**Date:** 2026-01-09 02:57:33 UTC

## Feedback

- `packages/app/src/lib/useCopyToClipboard.ts`: `navigator.clipboard` is used without checking availability/secure context. In non‑secure contexts or older browsers this throws; add a fallback (e.g., `document.execCommand('copy')`) or return a meaningful error before calling.
- `packages/app/src/lib/useCopyToClipboard.ts`: multiple rapid `copy()` calls create overlapping `setTimeout` resets; store/clear a timeout id before scheduling a new one to avoid flicker/race.
- `packages/app/src/components/ui/Tooltip.tsx`: pending timeout isn’t cleared on unmount; add `onCleanup` to clear `timeoutId` to avoid setting state after disposal.
