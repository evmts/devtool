# 28 TUI Explorer

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Context
TUI shell ready. Build explorer views: blocks list, tx list, block detail.

## Objective
Dashboard and block/tx navigation using `<select>` and `<scrollbox>` components.

## Research Phase
1. Read `opentui-ref/packages/core/src/examples/select-demo.ts`
2. Read `opentui-ref/packages/core/docs/getting-started.md` (SelectRenderable section)
3. Review `packages/app/src/components/BlocksTable.tsx` for data shape
4. Review `packages/app/src/lib/api.ts` for fetch patterns

## Tasks
- [ ] Create `components/explorer/Dashboard.tsx` (split: recent blocks + recent txs)
- [ ] Create `components/explorer/BlocksList.tsx` (scrollable select list)
- [ ] Create `components/explorer/TxsList.tsx` (scrollable select list)
- [ ] Create `components/explorer/BlockDetail.tsx` (block info + tx list)
- [ ] Create `views/ExplorerView.tsx` (view router: dashboard | block)
- [ ] Wire keyboard: `j/k` navigate, `Enter` select, `Esc` back
- [ ] Wire RPC: fetch blocks/txs from Alchemy or local API

## Files to Create
```
packages/tui/src/
  components/
    explorer/
      Dashboard.tsx
      BlocksList.tsx
      TxsList.tsx
      BlockDetail.tsx
  views/
    ExplorerView.tsx
```

## Component Patterns

### BlocksList
```tsx
import { createSignal, createResource, For } from "solid-js"

export function BlocksList(props: { onSelect: (block: number) => void }) {
  const [blocks] = createResource(fetchRecentBlocks)

  return (
    <scrollbox
      flexGrow={1}
      borderStyle="single"
      borderColor="#6BCF7F"
      title="Recent Blocks"
      scrollY
    >
      <select
        options={blocks()?.map(b => ({
          name: `#${b.number}`,
          description: `${b.txCount} txs | ${b.timestamp}`,
          value: b.number.toString()
        })) ?? []}
        onSelect={(idx, opt) => props.onSelect(Number(opt.value))}
      />
    </scrollbox>
  )
}
```

### Dashboard Layout
```tsx
export function Dashboard() {
  return (
    <box flexDirection="row" width="100%" height="100%">
      {/* Left: Blocks */}
      <box flexGrow={1} flexBasis="50%">
        <BlocksList onSelect={goToBlock} />
      </box>
      {/* Right: Txs */}
      <box flexGrow={1} flexBasis="50%">
        <TxsList onSelect={goToTx} />
      </box>
    </box>
  )
}
```

## Data Types
```ts
interface BlockSummary {
  number: number
  hash: string
  timestamp: number
  txCount: number
  gasUsed: bigint
}

interface TxSummary {
  hash: string
  blockNumber: number
  from: string
  to: string | null
  value: bigint
  status: "success" | "reverted"
}
```

## Keyboard Navigation
| Key | Action |
|-----|--------|
| `j` / `↓` | Next item |
| `k` / `↑` | Previous item |
| `Enter` | Select/open |
| `Esc` | Back to dashboard |
| `g` | Go to first |
| `G` | Go to last |
| `Tab` | Switch panel |

## Test Cases
- [ ] Dashboard shows two panels
- [ ] BlocksList fetches and displays blocks
- [ ] TxsList fetches and displays txs
- [ ] `j/k` navigates list
- [ ] `Enter` opens block/tx detail
- [ ] `Esc` returns to dashboard
- [ ] `Tab` switches focus between panels

## Verification
- [ ] Real data from Alchemy displayed
- [ ] Navigation smooth and responsive
- [ ] Focus indicators visible
- [ ] Memory stable with scrolling

## Dependencies
- Requires: 27-tui-setup
- Blocks: 29-tui-tx-detail
