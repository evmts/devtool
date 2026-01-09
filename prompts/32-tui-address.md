# 32 TUI Address & Contract

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Context
Simulation works. Build address and contract detail views.

## Objective
Address page (EOA/contract) and contract code viewer with source tabs.

## Research Phase
1. Review `packages/app/src/components/address/` for layout
2. Review `packages/app/src/components/contract/` for code viewer
3. Read `opentui-ref/packages/core/src/examples/code-demo.ts` for multi-file

## Tasks
- [ ] Create `components/address/AddressHeader.tsx` (type, balance, nonce)
- [ ] Create `components/address/AddressTxList.tsx` (recent txs)
- [ ] Create `components/contract/ContractTabs.tsx` (Code, ABI, Read, Write)
- [ ] Create `components/contract/ContractCode.tsx` (multi-file source viewer)
- [ ] Create `components/contract/ContractABI.tsx` (ABI JSON viewer)
- [ ] Create `views/AddressView.tsx` (EOA or contract detail)
- [ ] Wire keyboard: file navigation, tab switching

## Files to Create
```
packages/tui/src/
  components/
    address/
      AddressHeader.tsx
      AddressTxList.tsx
    contract/
      ContractTabs.tsx
      ContractCode.tsx
      ContractABI.tsx
  views/
    AddressView.tsx
```

## Component Patterns

### AddressHeader
```tsx
export function AddressHeader(props: { address: string, info: AddressInfo }) {
  return (
    <box height={4} borderStyle="single" borderColor="#4ECDC4" padding={1}>
      <box flexDirection="row" justifyContent="space-between">
        <box flexDirection="row" gap={1}>
          <text fg={props.info.isContract ? "#FFA657" : "#58A6FF"}>
            {props.info.isContract ? "📄 Contract" : "👤 EOA"}
          </text>
          <HashDisplay hash={props.address} />
        </box>
        <text fg="#888">{props.info.isContract && props.info.name}</text>
      </box>
      <box flexDirection="row" gap={4}>
        <KeyValue label="Balance" value={formatEther(props.info.balance)} />
        <KeyValue label="Nonce" value={props.info.nonce.toString()} />
        <Show when={props.info.isContract}>
          <KeyValue label="Verified" value={props.info.verified ? "✓" : "✗"} />
        </Show>
      </box>
    </box>
  )
}
```

### ContractCode (Multi-file)
```tsx
export function ContractCode(props: { sources: Record<string, string> }) {
  const files = () => Object.keys(props.sources)
  const [selectedFile, setSelectedFile] = createSignal(files()[0])

  return (
    <box flexDirection="column" flexGrow={1}>
      {/* File selector */}
      <box height={3}>
        <scrollbox scrollX width="100%">
          <box flexDirection="row" gap={1}>
            <For each={files()}>
              {(file) => (
                <text
                  fg={selectedFile() === file ? "#fff" : "#888"}
                  backgroundColor={selectedFile() === file ? "#3b82f6" : undefined}
                  onClick={() => setSelectedFile(file)}
                >
                  {" "}{file.split("/").pop()}{" "}
                </text>
              )}
            </For>
          </box>
        </scrollbox>
      </box>

      {/* Code view */}
      <scrollbox flexGrow={1} scrollY scrollX>
        <code
          content={props.sources[selectedFile()]}
          filetype="solidity"
          syntaxStyle={solcStyle}
        />
        <line_number target={/* code ref */} />
      </scrollbox>
    </box>
  )
}
```

### ContractTabs
```tsx
export function ContractTabs(props: { contract: ContractInfo }) {
  const [tab, setTab] = createSignal("code")

  return (
    <box flexDirection="column" flexGrow={1}>
      <tab_select
        options={[
          { name: "Code", value: "code" },
          { name: "ABI", value: "abi" },
          { name: "Read", value: "read" },
          { name: "Write", value: "write" },
        ]}
        onSelect={(_, opt) => setTab(opt.value)}
      />

      <box flexGrow={1}>
        <Switch>
          <Match when={tab() === "code"}>
            <ContractCode sources={props.contract.sources ?? {}} />
          </Match>
          <Match when={tab() === "abi"}>
            <ContractABI abi={props.contract.abi} />
          </Match>
          <Match when={tab() === "read"}>
            <text fg="#888">Read functions (coming soon)</text>
          </Match>
          <Match when={tab() === "write"}>
            <text fg="#888">Write functions (coming soon)</text>
          </Match>
        </Switch>
      </box>
    </box>
  )
}
```

### AddressView
```tsx
export function AddressView(props: { address: string }) {
  const [info] = createResource(() => props.address, fetchAddressInfo)

  return (
    <box flexDirection="column" flexGrow={1}>
      <Show when={info()}>
        <AddressHeader address={props.address} info={info()!} />

        <Show when={info()!.isContract} fallback={
          <AddressTxList address={props.address} />
        }>
          <ContractTabs contract={info()!} />
        </Show>
      </Show>
    </box>
  )
}
```

## Data Types
```ts
interface AddressInfo {
  address: string
  balance: bigint
  nonce: number
  isContract: boolean
  // Contract-specific
  name?: string
  verified?: boolean
  abi?: Abi
  sources?: Record<string, string>
  bytecode?: string
}
```

## Keyboard Navigation
| Key | Action |
|-----|--------|
| `[` / `]` | Switch tabs |
| `h` / `l` | Previous/next file |
| `j` / `k` | Scroll code |
| `g` / `G` | Top/bottom of file |
| `s` | Simulate function |
| `Esc` | Back |

## Test Cases
- [ ] EOA shows balance, nonce, tx list
- [ ] Contract shows code tabs
- [ ] Multi-file navigation works
- [ ] Syntax highlighting for Solidity
- [ ] Unverified shows bytecode
- [ ] ABI tab shows formatted JSON
- [ ] Tab switching instant

## Verification
- [ ] Load USDC contract (verified)
- [ ] Multi-file sources render
- [ ] Random EOA shows tx history
- [ ] Bytecode fallback works

## Dependencies
- Requires: 31-tui-simulation
- Blocks: 33-tui-userop
