# Review: e4ebb82

**Commit:** e4ebb821e9da3c9eaf083a0e4511a3c100ccfc54
**Message:** ♻️ refactor(app): extract AddressPageContent to separate component
**Date:** 2026-01-09 01:30:13 UTC

## Feedback

Missing styles regression: the tab/coming-soon/address-page styles that were embedded in the inline `<style>` inside the old script were removed and not reintroduced in `packages/app/src/components/address/AddressPageContent.tsx` or a stylesheet. This will drop tab styling and layout. Reintroduce those styles in a component-scoped CSS module, global stylesheet, or an Astro `<style>` block tied to the new component.

Possible layout regression: the removed `#address-root { min-height: ... }` in `packages/app/src/pages/app/address/[address].astro` no longer applies. If that minimum height is still needed, add an equivalent wrapper class/style around `AddressPageContent` or in the component’s container.
