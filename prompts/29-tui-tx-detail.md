# 29 TUI Transaction Detail

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Context
Explorer navigation works. Build tx detail view with tabs.

## Objective
Transaction detail page with Overview, Trace, Events, State tabs using `<tab_select>`.

## Research Phase
1. Read `opentui-ref/packages/core/src/examples/tab-select-demo.ts`
2. Review `packages/app/src/components/tx/` for component patterns
3. Review web app's TraceTree.tsx for call tree rendering

## Tasks
- [ ] Create `components/tx/TxHeader.tsx` (status, hash, basic info)
- [ ] Create `components/tx/TxTabs.tsx` (tab_select wrapper)
- [ ] Create `components/tx/TxOverview.tsx` (from/to/value/method)
- [ ] Create `components/tx/TxTrace.tsx` (call tree in scrollbox)
- [ ] Create `components/tx/TxEvents.tsx` (event list)
- [ ] Create `components/tx/TxStateChanges.tsx` (state diff)
- [ ] Create `views/TxView.tsx` (composition)
- [ ] Wire keyboard: `[/]` switch tabs, `d` open debugger

## Files to Create
```
packages/tui/src/
  components/
    tx/
      TxHeader.tsx
      TxTabs.tsx
      TxOverview.tsx
      TxTrace.tsx
      TxEvents.tsx
      TxStateChanges.tsx
  views/
    TxView.tsx
```

## Component Patterns

### TxHeader
```tsx
export function TxHeader(props: { tx: TxDetail }) {
  return (
    <box height={5} borderStyle="single" borderColor="#4ECDC4" padding={1}>
      <box flexDirection="row" justifyContent="space-between">
        <StatusBadge status={props.tx.status} />
        <HashDisplay hash={props.tx.hash} />
      </box>
      <box flexDirection="row" gap={2}>
        <KeyValue label="Block" value={props.tx.blockNumber.toString()} />
        <KeyValue label="Gas" value={`${props.tx.gasUsed}/${props.tx.gasLimit}`} />
        <KeyValue label="Fee" value={formatEther(props.tx.fee)} />
      </box>
    </box>
  )
}
```

### TxTabs
```tsx
const tabs = [
  { name: "Overview", value: "overview" },
  { name: "Trace", value: "trace" },
  { name: "Events", value: "events" },
  { name: "State", value: "state" },
]

export function TxTabs(props: { tx: TxDetail }) {
  const [tab, setTab] = createSignal("overview")

  return (
    <box flexDirection="column" flexGrow={1}>
      <tab_select
        options={tabs}
        tabWidth={12}
        onSelect={(_, opt) => setTab(opt.value)}
      />
      <box flexGrow={1}>
        <Switch>
          <Match when={tab() === "overview"}>
            <TxOverview tx={props.tx} />
          </Match>
          <Match when={tab() === "trace"}>
            <TxTrace tx={props.tx} />
          </Match>
          <Match when={tab() === "events"}>
            <TxEvents tx={props.tx} />
          </Match>
          <Match when={tab() === "state"}>
            <TxStateChanges tx={props.tx} />
          </Match>
        </Switch>
      </box>
    </box>
  )
}
```

### TxTrace (Call Tree)
```tsx
export function TxTrace(props: { tx: TxDetail }) {
  const [expanded, setExpanded] = createSignal<Set<string>>(new Set())
  const [selected, setSelected] = createSignal(0)

  const flatCalls = () => flattenTrace(props.tx.trace, expanded())

  return (
    <scrollbox flexGrow={1} scrollY title="Call Trace">
      <select
        options={flatCalls().map(c => ({
          name: `${"  ".repeat(c.depth)}${c.error ? "✗" : "→"} ${c.type}`,
          description: `${truncate(c.to)} ${c.method ?? c.input.slice(0,10)}`,
          value: c.id
        }))}
        onSelect={(idx) => setSelected(idx)}
      />
    </scrollbox>
  )
}
```

## Data Types
```ts
interface TxDetail {
  hash: string
  blockNumber: number
  status: "success" | "reverted"
  from: string
  to: string | null
  value: bigint
  gasUsed: bigint
  gasLimit: bigint
  fee: bigint
  input: string
  trace: CallFrame[]
  events: TxEvent[]
  stateChanges: StateChange[]
}

interface CallFrame {
  id: string
  type: "CALL" | "STATICCALL" | "DELEGATECALL" | "CREATE" | "CREATE2"
  from: string
  to: string
  input: string
  output: string
  value: bigint
  gas: bigint
  gasUsed: bigint
  error?: string
  depth: number
  children: CallFrame[]
}
```

## Keyboard Navigation
| Key | Action |
|-----|--------|
| `[` / `]` | Previous/next tab |
| `j` / `k` | Navigate trace/events |
| `Enter` | Expand/collapse call |
| `d` | Open debugger at step |
| `Esc` | Back to explorer |
| `y` | Copy hash |

## Test Cases
- [ ] Header shows tx status and hash
- [ ] Tabs switch content
- [ ] Trace tree renders with depth indentation
- [ ] Events list shows decoded params
- [ ] State changes show old/new values
- [ ] `d` navigates to debugger
- [ ] Failed tx shows revert reason

## Verification
- [ ] Real tx from Base loads
- [ ] Trace tree matches web app
- [ ] Tab switching instant
- [ ] Large traces scroll smoothly

## Dependencies
- Requires: 28-tui-explorer
- Blocks: 30-tui-debugger
