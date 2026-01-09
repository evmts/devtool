# 30 TUI Debugger

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Context
Tx detail works. Build 4-panel debugger matching web app.

## Objective
Tenderly-like 4-panel debugger: trace, source, stack, details with step navigation.

## Research Phase
1. Read `opentui-ref/packages/core/src/examples/code-demo.ts` for syntax highlighting
2. Review `packages/app/src/components/debugger/` for layout patterns
3. Review `packages/app/src/lib/debugger-state.ts` for step logic (reuse!)

## Tasks
- [ ] Create `components/debugger/DebuggerLayout.tsx` (2x2 grid)
- [ ] Create `components/debugger/ExecutionTrace.tsx` (step list with select)
- [ ] Create `components/debugger/SourceCode.tsx` (code with line highlight)
- [ ] Create `components/debugger/CallStack.tsx` (frame list)
- [ ] Create `components/debugger/StepDetails.tsx` (opcode/stack/memory)
- [ ] Create `components/debugger/Toolbar.tsx` (step controls)
- [ ] Create `views/DebuggerView.tsx` (composition)
- [ ] Reuse `packages/app/src/lib/debugger-state.ts` for step navigation
- [ ] Wire keyboard: `j/k` step, `o` over, `u` out, `r` jump to revert

## Files to Create
```
packages/tui/src/
  components/
    debugger/
      DebuggerLayout.tsx
      ExecutionTrace.tsx
      SourceCode.tsx
      CallStack.tsx
      StepDetails.tsx
      Toolbar.tsx
  views/
    DebuggerView.tsx
```

## Component Patterns

### DebuggerLayout (2x2 Grid)
```tsx
export function DebuggerLayout(props: { steps: Step[], currentStep: number }) {
  return (
    <box flexDirection="column" width="100%" height="100%">
      {/* Top row */}
      <box flexDirection="row" flexGrow={1} flexBasis="50%">
        {/* Top-left: Execution Trace */}
        <box flexGrow={1} flexBasis="40%">
          <ExecutionTrace steps={props.steps} current={props.currentStep} />
        </box>
        {/* Top-right: Source Code */}
        <box flexGrow={1} flexBasis="60%">
          <SourceCode step={props.steps[props.currentStep]} />
        </box>
      </box>
      {/* Bottom row */}
      <box flexDirection="row" flexGrow={1} flexBasis="50%">
        {/* Bottom-left: Call Stack */}
        <box flexGrow={1} flexBasis="40%">
          <CallStack step={props.steps[props.currentStep]} />
        </box>
        {/* Bottom-right: Step Details */}
        <box flexGrow={1} flexBasis="60%">
          <StepDetails step={props.steps[props.currentStep]} />
        </box>
      </box>
    </box>
  )
}
```

### SourceCode (with CodeRenderable)
```tsx
export function SourceCode(props: { step: Step }) {
  const sourceMap = () => props.step.sourceMap

  return (
    <box flexDirection="column" flexGrow={1} border borderColor="#6BCF7F">
      <text fg="#888">{sourceMap()?.file ?? "No source"}</text>
      <scrollbox flexGrow={1} scrollY>
        <code
          content={sourceMap()?.source ?? formatDisassembly(props.step)}
          filetype={sourceMap() ? "solidity" : "text"}
          syntaxStyle={solcStyle}
        />
        {/* Highlight current line */}
        <line_number
          target={/* code ref */}
          highlightLine={sourceMap()?.line}
          highlightColor="#264F78"
        />
      </scrollbox>
    </box>
  )
}
```

### ExecutionTrace
```tsx
export function ExecutionTrace(props: { steps: Step[], current: number }) {
  // Filter to calls-only or full based on mode
  const [mode, setMode] = createSignal<"calls" | "full">("calls")

  const filteredSteps = () => mode() === "calls"
    ? props.steps.filter(s => isCallOp(s.op))
    : props.steps

  return (
    <box flexDirection="column" flexGrow={1} border borderColor="#4ECDC4">
      <box height={1}>
        <text fg="#888">Trace ({mode()}) | Tab: toggle</text>
      </box>
      <scrollbox flexGrow={1} scrollY>
        <select
          options={filteredSteps().map((s, i) => ({
            name: `${s.depth > 0 ? "  ".repeat(s.depth) : ""}${s.op}`,
            description: s.error ? `ERROR: ${s.error}` : undefined,
            value: i.toString()
          }))}
          selectedIndex={props.current}
        />
      </scrollbox>
    </box>
  )
}
```

### StepDetails
```tsx
export function StepDetails(props: { step: Step }) {
  const [tab, setTab] = createSignal<"stack" | "memory" | "storage">("stack")

  return (
    <box flexDirection="column" flexGrow={1} border borderColor="#FFA657">
      <tab_select
        options={[
          { name: "Stack", value: "stack" },
          { name: "Memory", value: "memory" },
          { name: "Storage", value: "storage" },
        ]}
        onSelect={(_, opt) => setTab(opt.value)}
      />
      <scrollbox flexGrow={1} scrollY>
        <Switch>
          <Match when={tab() === "stack"}>
            <For each={props.step.stack}>
              {(val, i) => <text>{i()}: {val}</text>}
            </For>
          </Match>
          <Match when={tab() === "memory"}>
            <text>{formatHexDump(props.step.memory)}</text>
          </Match>
          <Match when={tab() === "storage"}>
            <For each={Object.entries(props.step.storage ?? {})}>
              {([slot, val]) => <text>{slot}: {val}</text>}
            </For>
          </Match>
        </Switch>
      </scrollbox>
    </box>
  )
}
```

## Keyboard Navigation
| Key | Action |
|-----|--------|
| `j` | Step forward |
| `k` | Step backward |
| `o` | Step over (skip into calls) |
| `u` | Step out (to parent frame) |
| `r` | Jump to revert/error |
| `Home` | First step |
| `End` | Last step |
| `Tab` | Cycle panel focus |
| `t` | Toggle calls/full trace |
| `Esc` | Back to tx detail |

## Data Types
```ts
// Reuse from packages/app/src/lib/debugger-state.ts
interface Step {
  index: number
  pc: number
  op: string
  gas: bigint
  gasCost: bigint
  depth: number
  stack: string[]
  memory: string
  storage?: Record<string, string>
  error?: string
  sourceMap?: {
    file: string
    line: number
    column: number
    source: string
  }
}
```

## Test Cases
- [ ] 4 panels render in 2x2 grid
- [ ] `j/k` steps through trace
- [ ] `o` steps over calls
- [ ] `u` steps out of current frame
- [ ] `r` jumps to revert/error
- [ ] Source code highlights current line
- [ ] Stack/memory/storage tabs work
- [ ] Panel focus cycles with Tab

## Verification
- [ ] Debug known reverted tx
- [ ] Source mapping shows correct line
- [ ] Step navigation matches web app
- [ ] Large traces (1000+ steps) perform well

## Dependencies
- Requires: 29-tui-tx-detail
- Blocks: 31-tui-simulation
