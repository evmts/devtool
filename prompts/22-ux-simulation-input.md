# 22 UX Simulation Input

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
- [ ] Badge and CopyButton components available

If any unchecked, STOP and ask user to provide missing items.

## Context
Redesigning the simulation input form with smart auto-detection and live preview, inspired by SimLinks' streamlined UX. Users can paste any of 5 input formats and the form will auto-detect and parse.

## Objective
Implement smart input auto-detection, live parsing preview, example chips, and collapsible advanced options.

## Research Phase
1. Review DESIGN.md section "Simulation UX Patterns" for input detection specs
2. Review PRD.md section "Simulation Input Requirements"
3. Search: "ethereum RLP transaction detection javascript"
4. Search: "solid.js accordion collapse component"
5. Plan: detection algorithm, preview card layout, example data

## Tasks
- [ ] Create `packages/app/src/lib/normalizeInput.ts`:
  - Function `detectInputType(input: string)` returns type + parsed data
  - Detect: tx hash (0x + 64 hex), signed RLP, JSON-RPC params, calldata+address, raw hex
  - Parse and extract: to, from, value, data, nonce, gas fields
  - Return normalized format for simulation
- [ ] Create `packages/app/src/components/sim/InputPreview.tsx`:
  - Props: `type`, `parsed` (from detectInputType)
  - Shows "Ready: [Type]" badge when valid
  - Displays parsed fields: To, From, Value, Data
  - Truncates long addresses/data with copy buttons
- [ ] Create `packages/app/src/components/sim/ExampleChips.tsx`:
  - Three quick-load buttons: Swap, Approve, Transfer
  - Each loads example data into textarea
  - Uses Badge component styling
- [ ] Create `packages/app/src/components/sim/AdvancedOptions.tsx`:
  - Collapsible accordion (default collapsed)
  - Contains: Sender override, Block pin, RPC source, Performance mode
  - Smooth expand/collapse animation
- [ ] Redesign `packages/app/src/components/SimForm.tsx`:
  - Single textarea input (replaces multi-field form)
  - Paste button with keyboard hint (V)
  - Live preview card below textarea
  - Example chips below preview
  - Advanced options accordion at bottom
  - Submit button with loading state

## Files to Create
- `packages/app/src/lib/normalizeInput.ts`
- `packages/app/src/components/sim/InputPreview.tsx`
- `packages/app/src/components/sim/ExampleChips.tsx`
- `packages/app/src/components/sim/AdvancedOptions.tsx`

## Files to Modify
- `packages/app/src/components/SimForm.tsx` (major redesign)
- `packages/app/src/pages/app/simulate/index.astro` (layout updates)

## Test Cases
- [ ] Tx hash (0x + 64 chars) detected as "Transaction Hash"
- [ ] JSON object with `to` and `data` detected as "JSON-RPC Transaction"
- [ ] RLP-encoded data (0x02f8...) detected as "Signed Transaction"
- [ ] Raw hex (0x + arbitrary) detected as "Raw Calldata"
- [ ] Invalid input shows error state (not "Ready")
- [ ] Example chip "Swap" loads Uniswap swap data
- [ ] Example chip "Approve" loads ERC20 approve data
- [ ] Example chip "Transfer" loads ETH transfer data
- [ ] Advanced options collapse/expand smoothly
- [ ] Paste button triggers paste from clipboard
- [ ] Preview updates live as user types

## Verification
- [ ] Paste real tx hash, verify preview shows hash
- [ ] Paste JSON-RPC params, verify all fields parsed
- [ ] Click example chips, verify data loads
- [ ] Expand/collapse advanced options
- [ ] Submit simulation, verify data passed correctly
- [ ] Mobile layout responsive

## Dependencies
- Requires: 20-ux-design-system, 21-ux-components-core
- Blocks: 23-ux-simulation-results (flows into results page)

## Implementation Notes

### Input Detection Algorithm
```typescript
export function detectInputType(input: string): DetectionResult {
  const trimmed = input.trim();

  // Tx hash: 0x + 64 hex chars
  if (/^0x[a-fA-F0-9]{64}$/.test(trimmed)) {
    return { type: 'tx_hash', parsed: { hash: trimmed } };
  }

  // JSON-RPC params
  try {
    const json = JSON.parse(trimmed);
    if (json.to || json.data) {
      return { type: 'json_rpc', parsed: normalizeJsonRpc(json) };
    }
  } catch {}

  // Signed RLP (EIP-2718 or legacy)
  if (/^0x(02|01|f8|f9)/.test(trimmed)) {
    return { type: 'signed_rlp', parsed: decodeRlp(trimmed) };
  }

  // Raw hex calldata
  if (/^0x[a-fA-F0-9]+$/.test(trimmed)) {
    return { type: 'raw_hex', parsed: { data: trimmed } };
  }

  return { type: 'unknown', error: 'Could not detect input type' };
}
```

### Example Data
```typescript
const EXAMPLES = {
  swap: {
    to: '0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45', // Uniswap Router
    data: '0x5ae401dc...', // exactInputSingle
    value: '0',
  },
  approve: {
    to: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', // USDC
    data: '0x095ea7b3...', // approve(spender, amount)
    value: '0',
  },
  transfer: {
    to: '0x0000000000000000000000000000000000000000',
    data: '0x',
    value: '1000000000000000000', // 1 ETH
  },
};
```
