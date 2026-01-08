# Tenderly Simulator & Debugger MVP Teardown

## Executive Summary (Key Findings)

1. **Integrated Simulation & Debugging Workflow**: Tenderly provides an IDE-like web interface where developers can simulate any Ethereum transaction on a forked state and then step through execution in a debugger. This seamless "simulate then debug" flow is core to Tenderly's value.

2. **Comprehensive Transaction Detail View**: Every transaction (real or simulated) gets a rich detail page showing decoded call traces, state diffs, events, gas usage, and more. Tenderly surfaces the full execution context from high-level function calls down to low-level opcodes.

3. **Four-Panel Debugger UI**: Tenderly's Debugger splits into four panels:
   - Execution Trace (call stack or opcode trace)
   - Source Code (active contract code with highlighting)
   - Stack Trace (nested calls leading to current point)
   - Call Details (JSON of the current call/opcode)

4. **Minimal Inputs, Maximal Insights**: To run a simulation, a user provides basic parameters (network, from, to, gas, value, and calldata) and optional overrides (state changes, block number/time). Tenderly returns complete execution results including success/failure, gas consumed, token transfers, events emitted, contracts touched, and precise state mutations.

5. **Critical Artifacts for UI**: The simulator produces:
   - Call trace tree (with each call's inputs, outputs, and gas)
   - Full opcode-by-opcode execution log (for debugging steps)
   - State diff (old vs new values for balances, storage, nonce, etc.)
   - Log/events list (decoded if ABI is known)

6. **MVP Scope (30-Day Build)**: A credible Tenderly-equivalent MVP must ship:
   - Transaction simulation on a forked state
   - Call trace viewer with decoded function names and revert reasons
   - Basic stepping debugger tied to source code
   - Tabs for events and state diffs

---

## Golden Path User Flows

### 1. Simulate a Transaction Before Sending

**Entry Point**: User starts on Tenderly's Simulator page or clicks "Simulate" from a transaction's detail page.

**Step-by-Step**:
1. **Choose Target Contract**: Select contract from dropdown or add custom ABI/bytecode
2. **Select Function & Inputs**: Pick function from ABI, fill in parameter fields with types
3. **Configure Transaction Params**: Specify sender (From), value, gas limit, gas price. Default uses latest state ("pending block"), can toggle to specific historical block number
4. **(Optional) State Overrides**: Add overrides to modify on-chain state (e.g., set token balance)
5. **(Optional) Edit Contract Code**: For verified contracts, can edit source code on-the-fly
6. **Run Simulation**: Click "Simulate" to execute in sandboxed EVM fork

**What User Learns**:
- Whether transaction would succeed/revert
- Revert reason if failed
- Token transfers and ETH movements
- State Changes tab to verify expected updates
- Events tab for emitted events

---

### 2. Replay & Debug an Existing Transaction by Hash

**Entry Point**: User pastes tx hash in Explorer search bar.

**Step-by-Step**:
1. **Open Transaction Overview**: See status, block number, timestamp, gas info, tokens transferred, decoded call trace
2. **Inspect Call Trace & Logs**: Skim trace panel, toggle additional detail (SLOAD/SSTORE, LOG ops), use search to find specific function names or addresses
3. **View Involved Contracts**: Click "Contracts" to see all contracts involved, inspect source code
4. **Launch Debugger**: Click "Debug" button, step through each opcode, use "Jump to Revert" shortcut
5. **Identify Root Cause**: Watch Call Info panel and Stack/Memory, use "Step Over"/"Step Up" to narrow down failure point
6. **Document or Fix**: Copy relevant info, leave comments on problematic trace lines

---

### 3. Investigate a Failed Transaction's Revert (Root Cause Analysis)

**Entry Point**: Pick a known failed transaction and open in Tenderly.

**Step-by-Step**:
1. **Locate Failure Point**: Note revert message, scroll to REVERT opcode in call trace
2. **Use Debugger Navigation**: Step forward until revert occurs, check Call Info panel for revert data
3. **Examine State & Variables**: Check State Changes tab, use Evaluate Expression feature to inspect variables
4. **Identify Root Cause**: Combine clues from call stack, state diff, events
5. **Report or Iterate**: Share link, use Re-Simulate with state overrides to test hypothesis

---

## UI Teardown: Page-by-Page Specification

### Simulation Creation Page

**Layout (Two-column form)**:

**Left Column - Target Contract & Function**:
- Contract Selector (dropdown or custom ABI)
- Function Selector (from ABI)
- Input Parameters Fields (typed inputs)
- Add Contract / Edit Source Links

**Right Column - Transaction Parameters & Overrides**:
- Block Context (Use Pending Block toggle, or specific block number)
- Basic Tx Fields: From, Gas, Gas Price, Value
- Optional Access List
- State Overrides (collapsible, add multiple)
- Block Header Overrides (timestamp, block number)
- Submit Button: "Simulate Transaction"

---

### Transaction Overview Page

**Layout**:
```
[Transaction Summary Header: Status, Tx Hash, Block, Time, Gas | Buttons: Debugger, Re-Simulate]
-------------------------------------------------------------------------------------------------
| Sidebar (contextual nav)    | Main Content                                                   |
| - Overview (selected)       | - Token Transfers / Asset Changes summary (top)                |
| - Contracts                 | - Call Trace (decoded, with toggles for Full/Storage/Logs)     |
| - Events                    |   (Call trace is scrollable, with search bar)                  |
| - State Changes             | - [Maybe other overview panels stacked]                        |
| - Debugger                  |                                                                |
| - Gas Profiler              |                                                                |
-------------------------------------------------------------------------------------------------
```

**Overview Section**:
- Top Summary Bar: status, tx hash, block, timestamp, gas used/provided, gas price
- Token Transfers panel: summary of all asset movements with USD values
- Decoded Call Trace: vertically scrollable list grouped by call frames, toggles for Full Trace/Storage/Logs

**Contracts Tab**: List of all contracts involved, click to view source code

**Events Tab**: Decoded events with name, contract, params, toggle for raw view

**State Changes Tab**: Grouped by address, showing Balance/Nonce/Storage changes with old -> new values

**Gas Profiler**: Flame chart visualization of gas usage (optional for MVP)

---

### Debugger Interface

**Desktop Layout (2x2 grid)**:
```
+-------------------------------+-------------------------------+
| Execution Trace               | Source Code                   |
| (Top-left panel)              | (Top-right panel)             |
+-------------------------------+-------------------------------+
| Stack Trace                   | Call Information              |
| (Bottom-left panel)           | (Bottom-right panel)          |
+-------------------------------+-------------------------------+
Toolbar: [Step Up] [Step Over] [Previous] [Next] [Evaluate]
```

**Execution Trace Panel**:
- Toggle between "Full Trace" and "Calls Only"
- Each line shows opcode/call with gas, status marker
- Search/filter capabilities
- Comments and priority icons (hover)

**Source Code Panel**:
- Dynamically loads correct file as you step
- Current line highlighted
- Read-only during debugging
- If no source: show disassembled bytecode

**Stack Trace Panel** (Call Stack):
- List of function calls leading to current point
- Click frame to jump to that context

**Call Information Panel**:
- Structured JSON with: FUNCTION, OPCODE, contract, caller, value, decoded inputs/outputs, gas stats
- Stack/memory content for current opcode

**Toolbar Behaviors**:
| Control | Action |
|---------|--------|
| Step Up | Move to previous call frame (finish current call) |
| Step Over | Execute next step, skip over internal calls |
| Previous/Next | Move to previous/next opcode |
| Evaluate | Input expression to evaluate in current context |

---

## Artifact Inventory (Data Requirements)

### Simulation Request Schema
```json
{
  "network_id": "1",
  "block_number": "latest",
  "from": "0x...",
  "to": "0x...",
  "input": "0x...abcdef",
  "value": "0x0",
  "gas": 8000000,
  "gas_price": 0,
  "state_overrides": {
    "0xContractAddr": {
      "storage": { "0xABC...001": "0x000...005" },
      "balance": "0x16345785d8a0000"
    }
  },
  "block_header": { "timestamp": 1700000000, "number": 15000000 },
  "save": true
}
```

### Execution Summary Schema
```json
{
  "status": "success",
  "error_message": "Revert: V3InvalidCaller()",
  "transaction_hash": "0x123...abc",
  "block_number": 17000000,
  "timestamp": 1670000000,
  "gas_used": 21000,
  "gas_limit": 8000000,
  "gas_price": "0",
  "fee_cost": "0 ETH",
  "logs": [],
  "internal_calls": [],
  "state_diff": {},
  "contracts_created": []
}
```

### Call Trace Schema
```json
[{
  "type": "CALL",
  "from": "0xAlice",
  "to": "0xContractA",
  "function": "deposit(uint256)",
  "input": "0xabcdef...",
  "decoded_input": { "amount": 1000 },
  "output": "0x...",
  "gas_provided": 100000,
  "gas_used": 80000,
  "error": null,
  "children": [{
    "type": "CALL",
    "from": "0xContractA",
    "to": "0xToken",
    "function": "transfer(address,uint256)",
    "decoded_input": { "to": "0xExchange", "amount": 1000 },
    "gas_used": 50000,
    "error": "Revert: ERC20: transfer amount exceeds balance",
    "children": []
  }],
  "logs": [],
  "storage_events": [],
  "steps": []
}]
```

### Debugger Step Schema
```json
{
  "pc": 123,
  "opcode": "SSTORE",
  "depth": 2,
  "gas_remaining": 50000,
  "gas_cost": 2100,
  "stack": ["0x000...001", "0xABC...000"],
  "memory": "0x...",
  "storage_diff": { "slot": "0x000...02", "old": "0x00", "new": "0xFF" },
  "position": { "file": "ContractA.sol", "line": 45, "column": 5 }
}
```

### State Diff Schema
```json
{
  "accounts": {
    "0xAlice": {
      "balance": { "before": "1000000000000000000", "after": "900000000000000000" },
      "nonce": { "before": 7, "after": 8 }
    }
  },
  "contracts": {
    "0xToken": {
      "storage": {
        "0xAAA...": { "before": "0x0000", "after": "0x03E8" }
      }
    },
    "0xNewContract": {
      "code": "<bytecode>",
      "created": true
    }
  }
}
```

### Event Schema
```json
{
  "name": "Transfer",
  "contract": "TokenABC",
  "contract_address": "0xTokenContract",
  "params": { "from": "0xAlice", "to": "0xBob", "value": 1000 },
  "raw": {
    "address": "0xTokenContract",
    "topics": ["0xddf252ad...", "0x...Alice", "0x...Bob"],
    "data": "0x..."
  }
}
```

---

## MVP Scope and Prioritization

### Must Ship (Table-Stakes)
| Feature | Rationale |
|---------|-----------|
| Transaction Simulation on Forked State | Foundation for all functionality |
| Decoded Call Trace (Calls & Revert Reason) | Users need to see what happened and where it failed |
| State Change Inspector | Verifying state effects is primary simulation reason |
| Event/Log Viewer | Events carry important outcome info |
| Basic Gas Statistics | Gas is critical metric |
| Interactive Debugger (Step Next/Prev/Into/Over) | Marquee feature of Tenderly |
| Source Code Integration (Verified Contracts) | Source-level debugging massively improves usability |
| Simulation UI Form (Minimal Version) | Needed for "simulate before send" use-case |
| Re-simulate from Tx Detail | Quick path for experimentation |
| Permalink & Data Persistence | Users share/revisit simulations |
| Basic UI Polish & Usability | Clean layout, readable formatting |

### Should Ship (High-Leverage)
- Gas Profiler (simplified breakdown, not full flame chart)
- State Override UI Elements (basic raw slot override)
- Support for Multi-Contract Projects
- Evaluate Expressions in Debugger (limited)
- Comments & Annotations on Trace (local-first)
- Partial Transaction Simulation (quick mode)
- Network & Fork Management (dropdown)

### Cut / Post-MVP
- Full Visual Gas Flame Chart
- Automated Breakpoints
- Reverse Step / Time-Travel Debugging
- Collaborative Sharing & Permissions
- Comprehensive Storage Decoding
- Bundled Transactions (Multi-tx simulation)
- Monitoring/Alerting integration
- Web3 Action/Script Execution
- Browser Extension integration

---

## Differentiation Opportunities (vs Tenderly)

| Opportunity | Description | Tenderly Moment |
|-------------|-------------|-----------------|
| Faster "Warm" Simulations | Keep forked state in memory, reduce re-fork overhead | After clicking "Re-Simulate," users wait for results |
| Deterministic Fork Control | Explicit snapshot & pin feature for reproducible simulations | Creating a Virtual Testnet fork is hidden under "Forks" |
| Improved Sharing | One-click public sharing of simulation results (read-only) | No easy public sharing without login |
| Local/Offline Debugging | Run debugger offline or self-hosted for privacy | Cloud-only; no offline capability |
| Enhanced Reproducibility for CI/CD | Export simulation as code (Foundry test scaffold) | Users manually write tests after debugging |
| User-Friendly State Override UX | Point-and-click override from state diff | Requires manual entry of complex override keys |
| Richer Data Export & API Access | One-click JSON/CSV export, "Copy as cURL" | Requires API setup to extract data |
| Deterministic Gas Analysis | Binary search for minimum gas limit | Only shows gas used, not minimum required |
| UI Performance with Massive Traces | Virtualization, auto-collapse repetitive patterns | Can be sluggish on large traces |
| Integrated Documentation and Hints | Pattern recognition, suggest common issues | Gives raw data but not guidance |

---

## 30-Day Implementation Checklist

| Task | Description |
|------|-------------|
| Backend: Tevm Simulation Endpoint | Execute transaction with given params on fork state, return trace/state/events/gas |
| Data Decoding Module | ABI decode inputs/outputs, events, source mapping, revert reasons |
| Database/Persistence Setup | Store simulation input/outputs, retrieve by ID |
| Frontend: Simulation Form UI | Contract/function dropdown, param inputs, advanced toggles |
| Frontend: Transaction Overview Page | Summary header, token transfers, call trace list |
| Frontend: Events Tab | Formatted events list with toggle for raw |
| Frontend: State Changes Tab | Grouped by address, old->new values |
| Frontend: Debugger UI Shell | Four-panel grid and toolbar |
| Debugger: Execution Trace Panel | List of steps, indenting, toggle buttons |
| Debugger: Source Code Panel | Load source, highlight current line |
| Debugger: Stack Trace Panel | Call hierarchy, update as user steps |
| Debugger: Call Info Panel | JSON info for current step |
| Debugger: Stepping Controls | Wire up Next/Prev/Over/Up buttons |
| Linking Overview and Debugger | Smooth transition between views |
| Testing Core Flows | Verify with known transactions (successful and failed) |
| Performance Tuning | Virtualization for large traces if needed |
| Polish & UX | Tooltips, error messages, edge case handling |
