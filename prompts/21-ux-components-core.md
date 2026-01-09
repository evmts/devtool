# 21 UX Components Core

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [ ] 20-ux-design-system completed
- [ ] Design tokens available in tokens.css

If any unchecked, STOP and ask user to provide missing items.

## Context
Creating reusable UI primitives that implement the interaction patterns defined in DESIGN.md. These components provide consistent loading states, feedback, and status indicators.

## Objective
Create core UI components: LoadingStepper, Badge, CopyButton, EmptyState, and useCopyToClipboard hook.

## Research Phase
1. Review DESIGN.md sections "Loading States", "Copy-to-Clipboard Feedback", "Empty States"
2. Search: "solid.js copy to clipboard hook"
3. Search: "solid.js animation stepper component"
4. Plan: component APIs, state management, animations

## Tasks
- [ ] Create `packages/app/src/lib/useCopyToClipboard.ts`:
  - Returns `{ copy, copied, error }`
  - `copied` is true for 2000ms after successful copy
  - Handles clipboard API errors gracefully
- [ ] Create `packages/app/src/components/ui/CopyButton.tsx`:
  - Uses useCopyToClipboard hook
  - Shows "Copied!" with checkmark when copied
  - Reverts to original state after 2s
  - Props: `value`, `label` (optional), `variant` (icon-only or with text)
- [ ] Create `packages/app/src/components/ui/LoadingStepper.tsx`:
  - Props: `steps: Array<{ label: string, status: 'pending' | 'active' | 'complete' }>`
  - Optional `progress: number` (0-100) for progress bar
  - Icons: circle (pending), spinner (active), checkmark (complete)
  - Animated transitions between states
- [ ] Create `packages/app/src/components/ui/Badge.tsx`:
  - Props: `variant: 'success' | 'warning' | 'error' | 'info'`
  - Props: `size: 'sm' | 'md' | 'lg'`
  - Optional icon slot
  - Uses semantic colors from tokens
- [ ] Create `packages/app/src/components/ui/EmptyState.tsx`:
  - Props: `icon`, `title`, `description`, `action` (optional button)
  - Centered layout with proper spacing
  - Uses design tokens for styling

## Files to Create
- `packages/app/src/lib/useCopyToClipboard.ts`
- `packages/app/src/components/ui/CopyButton.tsx`
- `packages/app/src/components/ui/LoadingStepper.tsx`
- `packages/app/src/components/ui/Badge.tsx`
- `packages/app/src/components/ui/EmptyState.tsx`

## Files to Modify
- None (new components only)

## Test Cases
- [ ] useCopyToClipboard copies text to clipboard
- [ ] useCopyToClipboard resets `copied` after 2000ms
- [ ] CopyButton shows "Copied!" feedback
- [ ] CopyButton handles clipboard errors gracefully
- [ ] LoadingStepper renders all step states correctly
- [ ] LoadingStepper animates spinner for active step
- [ ] LoadingStepper shows progress bar when progress prop provided
- [ ] Badge renders all variants with correct colors
- [ ] Badge renders all sizes correctly
- [ ] EmptyState renders icon, title, description
- [ ] EmptyState action button is clickable

## Verification
- [ ] Add CopyButton to tx hash display, verify feedback
- [ ] Add LoadingStepper to simulation loading, verify animation
- [ ] Add Badge to status indicators, verify colors
- [ ] Add EmptyState to empty warnings list, verify layout
- [ ] All components use design tokens

## Dependencies
- Requires: 20-ux-design-system
- Blocks: 22-ux-simulation-input, 23-ux-simulation-results (uses these components)

## Implementation Notes

### useCopyToClipboard Hook
```typescript
import { createSignal } from 'solid-js';

export function useCopyToClipboard() {
  const [copied, setCopied] = createSignal(false);
  const [error, setError] = createSignal<Error | null>(null);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setError(null);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setError(err as Error);
      setCopied(false);
    }
  };

  return { copy, copied, error };
}
```

### Badge Component API
```tsx
<Badge variant="success" size="md">
  <CheckIcon /> Success
</Badge>

<Badge variant="warning" size="sm">
  Unlimited
</Badge>
```

### LoadingStepper Component API
```tsx
<LoadingStepper
  steps={[
    { label: "Loading artifact", status: "complete" },
    { label: "Fetching chain state", status: "active" },
    { label: "Executing locally", status: "pending" }
  ]}
  progress={45}
/>
```
