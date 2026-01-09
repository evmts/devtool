# 20 UX Design System

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [ ] All previous phases completed with LGTM
- [ ] `pnpm install` runs successfully

If any unchecked, STOP and ask user to provide missing items.

## Context
Upgrading the visual design system to a premium dark theme inspired by Linear/Vercel aesthetics. This establishes the foundation for all UX polish work.

## Objective
Establish premium dark theme with OKLch colors, professional typography (Inter + JetBrains Mono), and consistent design tokens.

## Research Phase
1. Review DESIGN.md section "Visual Design System" for color palette specs
2. Review ARCHITECTURE.md section "Frontend Dependencies" for font loading approach
3. Search: "OKLch CSS color space browser support"
4. Search: "fontsource Inter JetBrains Mono setup"
5. Plan: token structure, gradient implementation, noise overlay

## Tasks
- [ ] Install font packages: `@fontsource/inter`, `@fontsource/jetbrains-mono`
- [ ] Create `packages/app/src/styles/tokens.css` with:
  - OKLch color variables (backgrounds, text, accent, semantics, borders)
  - Spacing scale (4px base: space-1 through space-12)
  - Border radius tokens (sm, md, lg, xl)
  - Transition duration tokens (fast, base, slow)
- [ ] Add background effects:
  - Radial gradient at top-left corner (blue tint, 5% opacity)
  - Radial gradient at bottom-right corner (purple tint, 5% opacity)
  - SVG noise overlay (2% white opacity)
- [ ] Update `packages/app/src/styles/global.css`:
  - Import tokens.css
  - Apply tokens to body/root
  - Set font families
  - Add base transition utilities
- [ ] Update `packages/app/src/layouts/BaseLayout.astro`:
  - Import font packages
  - Ensure font-display: swap
- [ ] Migrate existing color references to new token variables
- [ ] Update component inline styles to use CSS variables

## Files to Create
- `packages/app/src/styles/tokens.css`

## Files to Modify
- `packages/app/src/styles/global.css`
- `packages/app/src/layouts/BaseLayout.astro`
- `packages/app/src/layouts/AppLayout.astro`
- `packages/app/src/layouts/LandingLayout.astro`
- Various components with hardcoded colors

## Test Cases
- [ ] All pages render with new dark theme
- [ ] Inter font loads for UI text
- [ ] JetBrains Mono loads for code/addresses
- [ ] Background gradients visible
- [ ] Noise overlay subtle but present
- [ ] Colors perceptually uniform (no jarring transitions)
- [ ] Transitions smooth (200-300ms)

## Verification
- [ ] Visual inspection on landing page
- [ ] Visual inspection on dashboard
- [ ] Visual inspection on tx detail page
- [ ] Check network tab for font loading
- [ ] Check computed styles for OKLch values
- [ ] No console errors related to CSS

## Dependencies
- Requires: 19-polish (or earlier completion)
- Blocks: 21-ux-components-core (uses design tokens)

## Implementation Notes

### tokens.css Structure
```css
:root {
  /* Colors - OKLch */
  --color-background: oklch(0.13 0.01 260);
  --color-surface: oklch(0.17 0.01 260);
  --color-surface-elevated: oklch(0.20 0.01 260);
  /* ... etc */

  /* Spacing - 4px base */
  --space-1: 4px;
  --space-2: 8px;
  /* ... etc */

  /* Radii */
  --radius-sm: 4px;
  --radius-md: 8px;
  /* ... etc */

  /* Transitions */
  --transition-fast: 150ms ease;
  --transition-base: 200ms ease;
  --transition-slow: 300ms ease;
}
```

### Background Effects CSS
```css
body {
  background: var(--color-background);
  background-image:
    radial-gradient(ellipse at top left, oklch(0.5 0.1 220 / 0.05), transparent 50%),
    radial-gradient(ellipse at bottom right, oklch(0.5 0.1 280 / 0.05), transparent 50%);
}

body::before {
  content: '';
  position: fixed;
  inset: 0;
  background-image: url("data:image/svg+xml,..."); /* noise */
  opacity: 0.02;
  pointer-events: none;
}
```
