# 24 UX Accessibility

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [ ] 20-ux-design-system completed
- [ ] Core components (21-25) substantially complete

If any unchecked, STOP and ask user to provide missing items.

## Context
Adding comprehensive accessibility support across the application. This includes test IDs for automation, ARIA labels, focus management, and keyboard navigation.

## Objective
Implement data-testid attributes, ARIA labels, focus ring styling, keyboard shortcuts, and screen reader support.

## Research Phase
1. Review DESIGN.md section "Focus States"
2. Review PRD.md section "Accessibility Requirements"
3. Review ARCHITECTURE.md section "Accessibility Testing"
4. Search: "solid.js aria accessibility patterns"
5. Search: "playwright axe-core integration"
6. Plan: test ID naming convention, keyboard shortcut registry

## Tasks
- [ ] Define test ID naming convention in `packages/shared/src/test-ids.ts`:
  - Pattern: `{component}-{element}-{identifier}`
  - Export constants for all interactive elements
- [ ] Add `data-testid` to all interactive elements:
  - Buttons (submit, copy, navigate)
  - Form inputs (textarea, text fields, selects)
  - Links (navigation, external)
  - Tabs and tab panels
  - Table rows (clickable)
  - Modals and dialogs
- [ ] Add ARIA labels to all buttons and inputs:
  - `aria-label` for icon-only buttons
  - `aria-labelledby` where appropriate
  - `aria-describedby` for form validation
- [ ] Create focus ring styles in `global.css`:
  - 2px accent outline with 2px offset
  - Only visible on `:focus-visible` (keyboard focus)
  - Consistent across all focusable elements
- [ ] Create `packages/app/src/components/ui/SkipLink.tsx`:
  - "Skip to main content" link
  - Visible only on focus
  - Links to main content area
- [ ] Document keyboard shortcuts:
  - Search focus: `/` or `Cmd+K`
  - Navigation: Tab, Shift+Tab
  - Simulation paste: `V`
  - Debugger: j/k (next/prev), o (step over), u (step out), r (jump to revert)
- [ ] Add screen reader announcements for state changes:
  - Use `aria-live` regions for dynamic content
  - Announce: loading states, copy success, errors
- [ ] Install `@axe-core/playwright` in e2e package
- [ ] Add accessibility checks to E2E tests:
  - Run axe audit on each page
  - Assert no critical or serious violations

## Files to Create
- `packages/shared/src/test-ids.ts`
- `packages/app/src/components/ui/SkipLink.tsx`

## Files to Modify
- `packages/app/src/styles/global.css` (focus ring styles)
- `packages/app/src/layouts/BaseLayout.astro` (add SkipLink)
- All interactive components (add data-testid, aria-label)
- `packages/e2e/package.json` (add @axe-core/playwright)
- `packages/e2e/*.spec.ts` (add axe checks)

## Test Cases
- [ ] All buttons have data-testid attributes
- [ ] All form inputs have data-testid attributes
- [ ] All buttons have aria-label (or visible text)
- [ ] Focus ring visible on keyboard focus
- [ ] Focus ring not visible on mouse click
- [ ] SkipLink visible when focused, navigates to main
- [ ] `/` key focuses search input
- [ ] Tab navigates through all interactive elements in order
- [ ] Screen reader announces copy success
- [ ] axe-core reports no critical violations

## Verification
- [ ] Tab through entire landing page
- [ ] Tab through dashboard
- [ ] Tab through simulation form
- [ ] Tab through tx detail page
- [ ] Use VoiceOver to navigate simulation flow
- [ ] Run `pnpm test:e2e` with axe checks
- [ ] Verify no console errors

## Dependencies
- Requires: 20-ux-design-system, 21-25 components
- Blocks: None (can be done in parallel with 25)

## Implementation Notes

### Test ID Naming Convention
```typescript
// packages/shared/src/test-ids.ts
export const TEST_IDS = {
  // Search
  SEARCH_INPUT: 'search-input',
  SEARCH_SUBMIT: 'search-submit-btn',

  // Simulation
  SIM_TEXTAREA: 'sim-textarea',
  SIM_SUBMIT: 'sim-submit-btn',
  SIM_EXAMPLE_SWAP: 'sim-example-swap',
  SIM_EXAMPLE_APPROVE: 'sim-example-approve',
  SIM_EXAMPLE_TRANSFER: 'sim-example-transfer',

  // Results
  SIM_STATUS_BANNER: 'sim-status-banner',
  SIM_COPY_LINK: 'sim-copy-link-btn',
  SIM_COPY_JSON: 'sim-copy-json-btn',

  // Tables
  BLOCKS_TABLE: 'blocks-table',
  BLOCKS_ROW: 'blocks-row',
  TXS_TABLE: 'txs-table',
  TXS_ROW: 'txs-row',

  // ... etc
} as const;
```

### Focus Ring CSS
```css
:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

:focus:not(:focus-visible) {
  outline: none;
}
```

### Playwright axe Integration
```typescript
import AxeBuilder from '@axe-core/playwright';

test('page has no accessibility violations', async ({ page }) => {
  await page.goto('/app');
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});
```

### aria-live Announcements
```tsx
<div aria-live="polite" class="sr-only">
  {copied() && "Copied to clipboard"}
</div>
```
