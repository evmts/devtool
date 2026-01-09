# 33 TUI UserOperation

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Context
Address/contract views done. Build EIP-4337 UserOp support.

## Objective
UserOp detail page with lifecycle visualization and bundler tx linking.

## Research Phase
1. Review `packages/app/src/components/userop/` for patterns
2. Review `packages/app/src/lib/userop.ts` for data fetching
3. Review `packages/app/src/pages/api/data/userop.ts` for query

## Tasks
- [ ] Create `components/userop/UserOpHeader.tsx` (hash, sender, status)
- [ ] Create `components/userop/UserOpLifecycle.tsx` (validation -> execution)
- [ ] Create `components/userop/BundlerTxLink.tsx` (link to bundler tx)
- [ ] Create `components/userop/UserOpDetails.tsx` (calldata, paymaster, gas)
- [ ] Create `views/UserOpView.tsx` (composition)
- [ ] Reuse `lib/userop.ts` from web app (adapt fetch)

## Files to Create
```
packages/tui/src/
  components/
    userop/
      UserOpHeader.tsx
      UserOpLifecycle.tsx
      BundlerTxLink.tsx
      UserOpDetails.tsx
  views/
    UserOpView.tsx
```

## Component Patterns

### UserOpHeader
```tsx
export function UserOpHeader(props: { userop: UserOp }) {
  return (
    <box height={5} borderStyle="single" borderColor="#A855F7" padding={1}>
      <box flexDirection="row" justifyContent="space-between">
        <text fg="#A855F7" bold>EIP-4337 UserOperation</text>
        <StatusBadge status={props.userop.success ? "success" : "reverted"} />
      </box>
      <box flexDirection="row" gap={2}>
        <KeyValue label="Hash" value={truncate(props.userop.userOpHash)} />
        <KeyValue label="Sender" value={truncate(props.userop.sender)} />
        <KeyValue label="Nonce" value={props.userop.nonce.toString()} />
      </box>
    </box>
  )
}
```

### UserOpLifecycle
```tsx
export function UserOpLifecycle(props: { userop: UserOp }) {
  const steps = [
    { label: "Submitted", done: true },
    { label: "Validation", done: props.userop.validationSuccess },
    { label: "Execution", done: props.userop.success },
    { label: "Finalized", done: !!props.userop.txHash },
  ]

  return (
    <box flexDirection="column" borderStyle="single" borderColor="#6BCF7F" padding={1}>
      <text bold>Lifecycle</text>
      <box flexDirection="row" gap={2}>
        <For each={steps}>
          {(step, i) => (
            <>
              <box flexDirection="column" alignItems="center">
                <text fg={step.done ? "#22c55e" : "#888"}>
                  {step.done ? "●" : "○"}
                </text>
                <text fg={step.done ? "#fff" : "#888"}>{step.label}</text>
              </box>
              <Show when={i() < steps.length - 1}>
                <text fg="#888">→</text>
              </Show>
            </>
          )}
        </For>
      </box>
    </box>
  )
}
```

### BundlerTxLink
```tsx
export function BundlerTxLink(props: {
  txHash: string,
  onNavigate: (hash: string) => void
}) {
  return (
    <box
      borderStyle="single"
      borderColor="#4ECDC4"
      padding={1}
      onClick={() => props.onNavigate(props.txHash)}
    >
      <box flexDirection="row" justifyContent="space-between">
        <text>Bundler Transaction</text>
        <text fg="#58A6FF">{truncate(props.txHash)} →</text>
      </box>
      <text fg="#888">[Enter] View bundler tx | [d] Debug</text>
    </box>
  )
}
```

### UserOpDetails
```tsx
export function UserOpDetails(props: { userop: UserOp }) {
  const [tab, setTab] = createSignal("calldata")

  return (
    <box flexDirection="column" flexGrow={1}>
      <tab_select
        options={[
          { name: "Calldata", value: "calldata" },
          { name: "Paymaster", value: "paymaster" },
          { name: "Gas", value: "gas" },
        ]}
        onSelect={(_, opt) => setTab(opt.value)}
      />

      <scrollbox flexGrow={1} scrollY>
        <Switch>
          <Match when={tab() === "calldata"}>
            <code
              content={formatCalldata(props.userop.callData)}
              filetype="text"
            />
          </Match>
          <Match when={tab() === "paymaster"}>
            <Show when={props.userop.paymaster} fallback={
              <text fg="#888">No paymaster (self-sponsored)</text>
            }>
              <KeyValue label="Paymaster" value={props.userop.paymaster!} />
              <KeyValue label="Data" value={truncate(props.userop.paymasterData ?? "")} />
            </Show>
          </Match>
          <Match when={tab() === "gas"}>
            <KeyValue label="Call Gas" value={props.userop.callGasLimit.toString()} />
            <KeyValue label="Verification Gas" value={props.userop.verificationGasLimit.toString()} />
            <KeyValue label="Pre-verification Gas" value={props.userop.preVerificationGas.toString()} />
            <KeyValue label="Max Fee" value={formatGwei(props.userop.maxFeePerGas)} />
            <KeyValue label="Max Priority Fee" value={formatGwei(props.userop.maxPriorityFeePerGas)} />
            <KeyValue label="Actual Gas Used" value={props.userop.actualGasUsed?.toString() ?? "N/A"} />
          </Match>
        </Switch>
      </scrollbox>
    </box>
  )
}
```

## Data Types
```ts
interface UserOp {
  userOpHash: string
  sender: string
  nonce: bigint
  callData: string
  callGasLimit: bigint
  verificationGasLimit: bigint
  preVerificationGas: bigint
  maxFeePerGas: bigint
  maxPriorityFeePerGas: bigint
  paymaster?: string
  paymasterData?: string
  signature: string
  // Result
  success: boolean
  validationSuccess: boolean
  actualGasUsed?: bigint
  txHash?: string
  blockNumber?: number
}
```

## Keyboard Navigation
| Key | Action |
|-----|--------|
| `[` / `]` | Switch tabs |
| `Enter` | Navigate to bundler tx |
| `d` | Debug bundler tx |
| `s` | View sender address |
| `p` | View paymaster address |
| `Esc` | Back |

## Test Cases
- [ ] UserOp loads by hash
- [ ] Header shows status and addresses
- [ ] Lifecycle visualization correct
- [ ] Bundler tx link navigates
- [ ] Calldata tab shows formatted hex
- [ ] Paymaster info displays
- [ ] Gas breakdown accurate
- [ ] Debug opens debugger at bundler tx

## Verification
- [ ] Find real Base UserOp
- [ ] All lifecycle states render
- [ ] Bundler tx navigation works
- [ ] Paymaster info when applicable

## Dependencies
- Requires: 32-tui-address
- Blocks: None (TUI track complete)

## Notes
After completing TUI track:
1. Validate all features work end-to-end
2. Document any gaps vs web app
3. Use TUI for rapid iteration on new features
4. Keep TUI as reference implementation
