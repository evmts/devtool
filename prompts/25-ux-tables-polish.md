# 25 UX Tables Polish

## Status
- [x] Research & Planning
- [x] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [ ] 20-ux-design-system completed
- [ ] Design tokens available

If any unchecked, STOP and ask user to provide missing items.

## Context
Polishing table interactions to match the premium design aesthetic. Adding hover effects, row dividers, text truncation with tooltips, and responsive mobile stacking.

## Objective
Enhance table styling with hover effects, dividers, truncation, and responsive layouts.

## Research Phase
1. Review DESIGN.md section "Table Row Interactions"
2. Search: "solid.js tooltip component"
3. Search: "css text truncation with hover tooltip"
4. Plan: truncation component, tooltip behavior, responsive breakpoints

## Tasks
- [x] Create `packages/app/src/components/ui/TruncatedText.tsx`:
  - Props: `text`, `maxLength`, `copyable`
  - Truncates text with ellipsis when over maxLength
  - Shows full text on hover via tooltip
  - Optional copy button
- [x] Create `packages/app/src/components/ui/Tooltip.tsx`:
  - Simple tooltip component (already exists from prompt 21)
  - Appears on hover after 200ms delay
  - Positioned above element by default
  - Uses design tokens for styling
- [x] Update `packages/app/src/components/BlocksTable.tsx`:
  - Add hover effect: `var(--color-surface-elevated)` background
  - Add row dividers (border-bottom or divide-y pattern)
  - Truncate block hash with TruncatedText
  - Add cursor: pointer for clickable rows
  - Add responsive stacking for mobile
- [x] Update `packages/app/src/components/TxsTable.tsx`:
  - Add hover effect
  - Add row dividers
  - Truncate tx hash, addresses with TruncatedText
  - Add responsive stacking for mobile
- [x] Update `packages/app/src/components/AddressTxList.tsx`:
  - Add hover effect
  - Add row dividers
  - Truncate addresses with TruncatedText
- [x] Add table utility styles to `global.css`:
  - `.table-row-clickable` class
  - `.table-dividers` class
  - `.table-responsive` for mobile stacking

## Files to Create
- `packages/app/src/components/ui/TruncatedText.tsx`
- `packages/app/src/components/ui/Tooltip.tsx`

## Files to Modify
- `packages/app/src/components/BlocksTable.tsx`
- `packages/app/src/components/TxsTable.tsx`
- `packages/app/src/components/AddressTxList.tsx`
- `packages/app/src/styles/global.css` (table utilities)

## Test Cases
- [ ] Table rows highlight on hover
- [ ] Row dividers visible between rows
- [ ] Long addresses truncate with ellipsis
- [ ] Hovering truncated text shows tooltip with full value
- [ ] TruncatedText copy button works
- [ ] Tables stack vertically on mobile viewport (< 768px)
- [ ] Mobile stacked view shows labels for each cell
- [ ] Tooltip appears after 200ms hover delay
- [ ] Tooltip disappears on mouse leave

## Verification
- [ ] Check BlocksTable hover effect on dashboard
- [ ] Check TxsTable hover effect on dashboard
- [ ] Check truncation on tx hash column
- [ ] Check truncation on address columns
- [ ] Resize to mobile width, verify stacking
- [ ] Click truncated text copy button
- [ ] No layout shift on hover

## Dependencies
- Requires: 20-ux-design-system
- Blocks: None (can run parallel with 24)

## Implementation Notes

### TruncatedText Component
```tsx
import { Show, createSignal } from 'solid-js';
import { Tooltip } from './Tooltip';
import { CopyButton } from './CopyButton';

interface TruncatedTextProps {
  text: string;
  maxLength?: number;
  copyable?: boolean;
}

export function TruncatedText(props: TruncatedTextProps) {
  const maxLength = () => props.maxLength ?? 10;
  const shouldTruncate = () => props.text.length > maxLength();
  const displayText = () =>
    shouldTruncate()
      ? `${props.text.slice(0, 6)}...${props.text.slice(-4)}`
      : props.text;

  return (
    <span class="truncated-text">
      <Show when={shouldTruncate()} fallback={<span>{props.text}</span>}>
        <Tooltip content={props.text}>
          <span class="truncated">{displayText()}</span>
        </Tooltip>
      </Show>
      <Show when={props.copyable}>
        <CopyButton value={props.text} variant="icon-only" />
      </Show>
    </span>
  );
}
```

### Table Hover CSS
```css
.table-row {
  transition: background-color var(--transition-fast);
}

.table-row:hover {
  background-color: var(--color-surface-elevated);
}

.table-row-clickable {
  cursor: pointer;
}
```

### Responsive Table Stacking
```css
@media (max-width: 768px) {
  .table-responsive tbody tr {
    display: flex;
    flex-direction: column;
    padding: var(--space-4);
    border-bottom: 1px solid var(--color-border);
  }

  .table-responsive tbody td {
    display: flex;
    justify-content: space-between;
    padding: var(--space-2) 0;
  }

  .table-responsive tbody td::before {
    content: attr(data-label);
    font-weight: 500;
    color: var(--color-text-secondary);
  }

  .table-responsive thead {
    display: none;
  }
}
```

### Row Dividers
```css
.table-dividers tbody tr {
  border-bottom: 1px solid var(--color-border);
}

.table-dividers tbody tr:last-child {
  border-bottom: none;
}
```
