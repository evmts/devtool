# 23 UX Simulation Results

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Pre-Flight Check
Required before starting:
- [ ] 20-ux-design-system completed
- [ ] 21-ux-components-core completed
- [ ] Badge, CopyButton, EmptyState components available

If any unchecked, STOP and ask user to provide missing items.

## Context
Enhancing the simulation results page with a summary grid, token badges, warning callouts, and action bar. This provides at-a-glance understanding of simulation outcomes.

## Objective
Implement summary grid (Net Effect, Approvals, Warnings), token badges, severity-colored warning callouts, and action bar with copy functionality.

## Research Phase
1. Review DESIGN.md section "Simulation Results UX"
2. Review PRD.md section "Simulation Results Requirements"
3. Search: "ethereum token transfer detection from trace"
4. Plan: data extraction from simulation result, badge logic, warning detection

## Tasks
- [ ] Create `packages/app/src/components/sim/StatusBanner.tsx`:
  - Props: `status: 'success' | 'reverted'`, `gasUsed`, `gasLimit`, `revertReason`
  - Green banner for success, red for reverted
  - Shows gas used / gas limit
  - Shows decoded revert reason if reverted
- [ ] Create `packages/app/src/components/sim/SummaryGrid.tsx`:
  - 3-column layout (stacks on mobile)
  - Slots for: NetEffect, Approvals, Warnings
  - Card styling with headers
- [ ] Create `packages/app/src/components/sim/NetEffect.tsx`:
  - Props: `transfers: Array<{ token, symbol, amount, direction }>`
  - Shows token transfers with +/- indicators
  - Green for received, red for sent
  - Uses TokenBadge for display
- [ ] Create `packages/app/src/components/sim/TokenBadge.tsx`:
  - Props: `symbol`, `amount`, `direction: 'in' | 'out'`
  - Props: `unlimited?: boolean`, `newSpender?: boolean`
  - Color coding: green (in), red (out), amber (unlimited), blue (new spender)
- [ ] Create `packages/app/src/components/sim/ApprovalsList.tsx`:
  - Props: `approvals: Array<{ token, spender, amount }>`
  - Shows approval details with badges
  - Highlights unlimited approvals
  - Highlights new spenders
- [ ] Create `packages/app/src/components/sim/WarningCallout.tsx`:
  - Props: `severity: 'error' | 'warning' | 'info'`, `title`, `description`
  - Colored border: red (error), amber (warning), blue (info)
  - Icon based on severity
- [ ] Create `packages/app/src/components/sim/WarningsList.tsx`:
  - Props: `warnings: Array<{ severity, title, description }>`
  - Renders list of WarningCallout components
  - Shows EmptyState when no warnings
- [ ] Create `packages/app/src/components/sim/ActionBar.tsx`:
  - Buttons: Copy SimLink, Copy JSON, Download, Connect Wallet
  - Uses CopyButton for copy actions
  - Download generates JSON file
- [ ] Integrate components into `packages/app/src/pages/app/sim/[id].astro`:
  - Add StatusBanner at top
  - Add SummaryGrid below banner
  - Keep existing tabs below grid

## Files to Create
- `packages/app/src/components/sim/StatusBanner.tsx`
- `packages/app/src/components/sim/SummaryGrid.tsx`
- `packages/app/src/components/sim/NetEffect.tsx`
- `packages/app/src/components/sim/TokenBadge.tsx`
- `packages/app/src/components/sim/ApprovalsList.tsx`
- `packages/app/src/components/sim/WarningCallout.tsx`
- `packages/app/src/components/sim/WarningsList.tsx`
- `packages/app/src/components/sim/ActionBar.tsx`

## Files to Modify
- `packages/app/src/pages/app/sim/[id].astro`

## Test Cases
- [ ] StatusBanner shows green for successful simulation
- [ ] StatusBanner shows red with revert reason for failed simulation
- [ ] SummaryGrid renders 3 columns on desktop
- [ ] SummaryGrid stacks to 1 column on mobile
- [ ] NetEffect shows +/- amounts with correct colors
- [ ] TokenBadge shows unlimited warning for max uint256 approvals
- [ ] ApprovalsList highlights new spender addresses
- [ ] WarningCallout renders with correct severity colors
- [ ] ActionBar Copy SimLink copies correct URL
- [ ] ActionBar Copy JSON copies simulation result
- [ ] ActionBar Download generates .json file

## Verification
- [ ] Run successful simulation, verify green status banner
- [ ] Run failing simulation, verify red banner with reason
- [ ] Simulation with token transfers shows NetEffect correctly
- [ ] Simulation with approval shows in ApprovalsList
- [ ] High gas simulation shows warning
- [ ] Copy buttons show "Copied!" feedback
- [ ] Download produces valid JSON file

## Dependencies
- Requires: 20-ux-design-system, 21-ux-components-core, 22-ux-simulation-input
- Blocks: None

## Implementation Notes

### Warning Detection Logic
```typescript
function detectWarnings(result: SimulationResult): Warning[] {
  const warnings: Warning[] = [];

  // High gas usage (>80% of limit)
  if (result.gasUsed / result.gasLimit > 0.8) {
    warnings.push({
      severity: 'warning',
      title: 'High gas usage',
      description: `Using ${Math.round(result.gasUsed / result.gasLimit * 100)}% of gas limit`,
    });
  }

  // Unlimited approval
  const unlimitedApprovals = result.approvals?.filter(
    a => a.amount === MAX_UINT256
  );
  if (unlimitedApprovals?.length) {
    warnings.push({
      severity: 'warning',
      title: 'Unlimited token approval',
      description: 'This grants unlimited spending permission',
    });
  }

  // First interaction with contract
  // ... etc

  return warnings;
}
```

### SimLink Format
```
https://explorer.base.org/app/sim/{simId}
```
SimId encodes: chainId, block, input params (or stored in R2)
