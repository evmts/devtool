# 31 TUI Simulation

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Context
Debugger works. Build simulation form and result view.

## Objective
Simulation input form + result display with re-simulate flow.

## Research Phase
1. Read `opentui-ref/packages/core/src/examples/input-demo.ts`
2. Review `packages/app/src/components/sim/` for form patterns
3. Review `packages/app/src/lib/sim-store.ts` (adapt for SQLite)

## Tasks
- [ ] Create `components/sim/SimForm.tsx` (main form)
- [ ] Create `components/sim/ContractInput.tsx` (address input)
- [ ] Create `components/sim/FunctionSelector.tsx` (ABI function dropdown)
- [ ] Create `components/sim/ParamsInput.tsx` (dynamic param inputs)
- [ ] Create `components/sim/TxContextInput.tsx` (from/value/gas)
- [ ] Create `components/sim/StateOverrides.tsx` (JSON textarea)
- [ ] Create `components/sim/SimResult.tsx` (reuse tx components)
- [ ] Create `views/SimView.tsx` (form or result)
- [ ] Adapt `lib/sim-store.ts` for SQLite persistence
- [ ] Wire Tevm execution (direct, no worker needed in TUI)

## Files to Create
```
packages/tui/src/
  components/
    sim/
      SimForm.tsx
      ContractInput.tsx
      FunctionSelector.tsx
      ParamsInput.tsx
      TxContextInput.tsx
      StateOverrides.tsx
      SimResult.tsx
  views/
    SimView.tsx
  lib/
    sim-store.ts (SQLite version)
```

## Component Patterns

### SimForm
```tsx
export function SimForm(props: { onSubmit: (params: SimParams) => void }) {
  const [to, setTo] = createSignal("")
  const [from, setFrom] = createSignal("")
  const [value, setValue] = createSignal("0")
  const [data, setData] = createSignal("")
  const [abi, setAbi] = createSignal<Abi | null>(null)
  const [selectedFn, setSelectedFn] = createSignal<string | null>(null)

  // Fetch ABI when contract address entered
  createEffect(() => {
    if (isAddress(to())) {
      fetchAbi(to()).then(setAbi)
    }
  })

  return (
    <box flexDirection="column" padding={1} gap={1}>
      <text bold>Simulate Transaction</text>

      <ContractInput value={to()} onChange={setTo} />

      <Show when={abi()}>
        <FunctionSelector
          abi={abi()!}
          selected={selectedFn()}
          onSelect={setSelectedFn}
        />
        <Show when={selectedFn()}>
          <ParamsInput
            fn={abi()!.find(f => f.name === selectedFn())}
            onEncode={setData}
          />
        </Show>
      </Show>

      <TxContextInput
        from={from()}
        value={value()}
        onFromChange={setFrom}
        onValueChange={setValue}
      />

      <box flexDirection="row" gap={2}>
        <text fg="#22c55e">[Enter] Run Simulation</text>
        <text fg="#888">[Esc] Cancel</text>
      </box>
    </box>
  )
}
```

### ContractInput
```tsx
export function ContractInput(props: { value: string, onChange: (v: string) => void }) {
  return (
    <box flexDirection="row" gap={1}>
      <text width={12}>Contract:</text>
      <input
        value={props.value}
        placeholder="0x..."
        width={44}
        onChange={props.onChange}
      />
      <Show when={isAddress(props.value)}>
        <text fg="#22c55e">✓</text>
      </Show>
    </box>
  )
}
```

### FunctionSelector
```tsx
export function FunctionSelector(props: {
  abi: Abi,
  selected: string | null,
  onSelect: (name: string) => void
}) {
  const functions = () => props.abi.filter(f => f.type === "function")

  return (
    <box flexDirection="column">
      <text>Function:</text>
      <select
        options={functions().map(f => ({
          name: f.name,
          description: `(${f.inputs?.map(i => i.type).join(", ")})`,
          value: f.name
        }))}
        onSelect={(_, opt) => props.onSelect(opt.value)}
      />
    </box>
  )
}
```

### SimResult
```tsx
export function SimResult(props: { result: SimulationResult }) {
  // Reuse tx components for trace/events/state
  return (
    <box flexDirection="column" flexGrow={1}>
      <box height={3} borderStyle="single" borderColor={props.result.success ? "#22c55e" : "#ef4444"}>
        <text>{props.result.success ? "✓ Success" : "✗ Reverted"}</text>
        <text fg="#888">Gas: {props.result.gasUsed.toString()}</text>
      </box>

      <TxTabs tx={{
        trace: props.result.trace,
        events: props.result.events,
        stateChanges: props.result.stateChanges,
        ...props.result
      }} />

      <box height={1}>
        <text fg="#888">[r] Re-simulate | [d] Debug | [Esc] Back</text>
      </box>
    </box>
  )
}
```

## SQLite Sim Store
```ts
// Adapt from packages/app/src/lib/sim-store.ts
import { Database } from "bun:sqlite"

const db = new Database("devtool.db")

export function saveSim(id: string, input: SimParams, result: SimulationResult) {
  db.run(
    "INSERT OR REPLACE INTO simulations (id, input, result, created) VALUES (?, ?, ?, ?)",
    id, JSON.stringify(input), JSON.stringify(result), Date.now()
  )
}

export function getSim(id: string): { input: SimParams, result: SimulationResult } | null {
  const row = db.query("SELECT input, result FROM simulations WHERE id = ?").get(id)
  if (!row) return null
  return {
    input: JSON.parse(row.input),
    result: JSON.parse(row.result)
  }
}

export function getRecentSims(limit = 10) {
  return db.query("SELECT id, input, created FROM simulations ORDER BY created DESC LIMIT ?")
    .all(limit)
    .map(r => ({ id: r.id, input: JSON.parse(r.input), created: r.created }))
}
```

## Keyboard Navigation
| Key | Action |
|-----|--------|
| `Tab` | Next field |
| `Shift+Tab` | Previous field |
| `Enter` | Submit / select |
| `j/k` | Navigate dropdown |
| `r` | Re-simulate (on result) |
| `d` | Debug (on result) |
| `Esc` | Cancel / back |

## Test Cases
- [ ] Form renders all fields
- [ ] Contract address validates
- [ ] ABI loads and populates function list
- [ ] Dynamic params render per function
- [ ] Simulation runs and shows result
- [ ] Result reuses tx trace/events components
- [ ] Re-simulate preserves inputs
- [ ] Sim persisted to SQLite

## Verification
- [ ] Simulate USDC transfer
- [ ] Result shows trace + events
- [ ] Debug opens debugger
- [ ] Re-sim works after restart

## Dependencies
- Requires: 30-tui-debugger
- Blocks: 32-tui-address
