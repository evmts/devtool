# UI Design Spec v0.1
## Base Explorer + Tevm Debugger (MVP)

## UX Goals
- Explorer that feels instant: SPA-like navigation, progressive rendering, virtualization where needed
- Debugger-first: most UI decisions optimize "find why it reverted" quickly
- Local-first: app works offline with cached pages; sync happens incrementally when online
- Base-native: EIP-4337 UserOperations are first-class (not buried)

## Non-goals (MVP UI)
- Multi-chain UI
- Complex collaboration UI (teams/RBAC/comments)
- Gas flame chart (optional later)

---

## 1) Information Architecture

### Routes (app scope)
| Route | Purpose |
|-------|---------|
| `/app` | Dashboard (latest activity) |
| `/app/blocks` | Latest blocks list |
| `/app/block/:blockNumber` | Block detail |
| `/app/tx/:txHash` | Transaction detail |
| `/app/address/:address` | Address detail (EOA/contract) |
| `/app/contract/:address` | Contract detail (if contract) |
| `/app/userop/:userOpHash` | UserOperation detail (EIP-4337) |
| `/app/simulate` | New simulation |
| `/app/sim/:simId` | Simulation result (same UI as tx detail + "Simulated") |
| `/app/search?q=...` | Search fallback (rare; usually redirect) |

### Primary Nav (left sidebar)
- Dashboard
- Blocks
- Simulate
- (Optional) UserOps

### Global Utilities (top bar)
- Search (tx hash / address / block number / UserOp hash)
- Connectivity state (Online/Offline)
- Sync indicator (subtle)
- Settings (minimal)

---

## 2) Global App Shell

### Layout (desktop)
```
+--------------------------------------------------------------+
| Top Bar: [Search..........................] [Status] [gear]   |
+---------------+----------------------------------------------+
| Left Nav      | Main Content                                 |
| - Dashboard   |                                              |
| - Blocks      |                                              |
| - Simulate    |                                              |
| - (UserOps)   |                                              |
+---------------+----------------------------------------------+
```

### Layout (mobile)
- Top bar: search + hamburger
- Nav becomes bottom sheet / slide-out drawer
- Debugger uses stacked panels with a "panel switcher"

### Visual System (tokens)
| Token | Value |
|-------|-------|
| Type | mono for hex/code; sans for UI |
| Density | compact (explorer), with readable spacing |
| Elevation | 3 levels: background, card, panel |
| Color | neutral base + semantic states (Success, Warning, Error, Stale/Offline) |

### PWA + Service Worker Scope
- Service worker registered at `/sw.js` with scope `/` (so marketing pages have basic offline)
- PWA manifest scope + start_url: `/app/` (installed app is app-only)

### Global Affordances
- Copy chips everywhere for: address, tx hash, userOp hash, calldata
- Open in new tab icon for deep links
- Share icon: copies current URL

---

## 3) Global Interaction Patterns

### Search Behavior
Detect query type immediately:
| Pattern | Destination |
|---------|-------------|
| `0x` length 66 | tx hash |
| `0x` length 42 | address (EOA/contract) |
| digits | block number |
| userOp hash pattern | userOp route |

On enter: redirect to canonical page; no "results list" unless ambiguous.

### Data Loading Strategy
- Always show skeleton + immediate summary
- Heavy panels lazy-load: full opcode trace, large state diffs, large events lists
- For long lists: virtualization

### Offline/Local-first Indicators
- Top bar: dot + label ("Online" / "Offline (cached)")
- Page-level: small banner only when needed ("Offline: showing cached data" / "Reconnected: updating...")

---

## 4) Page Specifications

### 4.1 Dashboard (`/app`)
**Purpose**: latest Base activity + entry points to debugging/simulation

**Layout**: Two-column grid (desktop), single column (mobile)

**Panels**:
- Latest Blocks (table)
- Latest Transactions (table)
- (Optional) Latest UserOps
- Quick actions: "Simulate", "Paste tx hash", "Paste userOp hash"

**Blocks Table Columns**: Block # (link), Age, Txs count, Gas used %, Fee recipient (optional), Size (optional)

**Txs Table Columns**: Hash (short), Age, From -> To (chips), Method (decoded or 4-byte), Value, Status

**States**:
- Empty: "No data yet"
- Offline: show last cached blocks/txs; show timestamp of last update

---

### 4.2 Blocks List (`/app/blocks`)
**Layout**: Header ("Blocks"), Controls (Refresh, Page size 25/50/100), Table (full-height)

**Interactions**: Infinite scroll or pagination; clicking block opens Block detail

---

### 4.3 Block Detail (`/app/block/:blockNumber`)
**Header**: Title (Block #12345678), Subheader row (Timestamp, Hash copy, Parent hash link, Gas used/limit, Tx count)

**Body Sections**:
- Overview card (key/value grid)
- Transactions list (table: Hash, status, from, to, method, gas used, value)
- Filter: "Failed only" toggle

**UX Notes**: Tx list must virtualize for large blocks; clicking tx opens Tx detail

---

### 4.4 Transaction Detail (`/app/tx/:txHash`)
**Core explorer page**

**Top Header (sticky)**:
- Left: Status pill (Success/Reverted), Tx hash (copy + share), "Open in debugger" primary button
- Right quick facts: Block #, Age, Fee, Gas used/limit

**Secondary Action Row**: "Replay", "Simulate from this", "Copy calldata", "Copy as JSON" (optional)

**Main Body Layout (desktop)**:
- Left: primary content (tabs)
- Right: side inspector (always visible) - Addresses, Method decode, Value, Nonce, Raw tx fields (collapsed)

**Tab Set (must ship)**:
| Tab | Content |
|-----|---------|
| Overview | Transfers summary, Contracts involved chips, Quick trace (calls-only tree with expand) |
| Trace | Full trace view with filters + search |
| Events | Decoded events list with filter by contract, search |
| State Changes | Grouped by address (Balance, Nonce, Storage) |
| Debugger | Full 4-panel view |

**EIP-4337 Discovery (tx detail)**:
- If tx is a bundler tx: show "UserOperations" panel with list + links
- If tx maps to a single UserOp: show a direct link to UserOp detail

**Trace Tab Toolbar**:
- Search within trace
- Toggle: Calls only / Full
- Toggle: Show storage ops
- Toggle: Show logs ops

**Trace List Rendering**:
- Indentation by depth
- Each row: icon, label, gas delta (optional), status marker
- Revert row is visually distinct; click jumps debugger

**State Changes Tab**:
- Grouped by address (header chip + contract name)
- Subsections: Balance, Nonce, Storage
- Storage: decoded variable names if available, always raw slot key in details
- Values: old -> new (hex + optional decoded number)
- Controls: Filter (Only storage / Only balances), Search (address/slot/variable)

---

### 4.5 Debugger (Tx or Sim)
**Desktop Layout (Tenderly-like 2x2)**:
```
+-------------------------------+-------------------------------+
| Execution Trace               | Source Code                   |
| (interactive list)            | (highlight current line)      |
+-------------------------------+-------------------------------+
| Call Stack                    | Step Details                  |
| (call frames)                 | (structured JSON viewer)      |
+-------------------------------+-------------------------------+
Toolbar (sticky bottom): [Prev] [Next] [Step Over] [Step Out] [Jump to Revert]
```

**Execution Trace Panel**:
- Modes: Calls only (default for huge traces), Full trace (opcodes)
- Filters: storage ops, logs ops
- Search box: find function/opcode/address
- Interaction: clicking row selects step and syncs other panels; "Jump to revert" selects first revert step

**Source Code Panel**:
- If verified: file path dropdown, line highlight for current step, minimap optional
- If no source: show bytecode disassembly (PC, opcode, stack effect)
- Always show contract address + name in header

**Call Stack Panel**:
- List of frames from root -> current
- Each frame: function name (if decoded), contract, file:line (if known)
- Clicking frame sets context (if supported)

**Step Details Panel**:
- Structured viewer (not raw JSON dump):
  - Opcode + PC
  - Depth
  - Gas remaining / gas cost
  - Call context: from/to/value
  - If CALL boundary: decoded args, return data
  - If SLOAD/SSTORE: slot + value(s)
  - Revert data decode if present
- Provide "Copy step JSON"

**Toolbar Behaviors**:
| Button | Action |
|--------|--------|
| Prev/Next | step index +/- 1 |
| Step Over | if current is CALL, jump to return point at same depth |
| Step Out | jump to next step with depth-1 |
| Jump to Revert | first revert (or current call's revert) |

**Keyboard Shortcuts (MVP minimal)**: j/k (next/prev), o (step over), u (step out), r (jump to revert)

**Performance UX**: Trace virtualization mandatory for large traces; default to Calls-only; Full trace opt-in with warning

---

### 4.6 Simulation (`/app/simulate`)
**Page Layout**: Two-column form (desktop), single column (mobile)

**Left Column (Target + Inputs)**:
- Mode toggle: "Function mode" (preferred) / "Raw calldata mode" (advanced)
- Contract address input + "Fetch ABI/source" button
- If ABI loaded: Function dropdown, Parameter input fields from ABI
- If ABI not loaded: Calldata textarea + decode selector helper

**Right Column (Tx context)**:
- From address input
- Value (ETH) input
- Gas limit (optional; default auto)
- Advanced (collapsible): State overrides (JSON editor), Timestamp override

**Submit**: Primary "Simulate", Secondary "Reset"

**Post-submit**: Redirect to `/app/sim/:simId` (same layout as Tx detail, header pill: "Simulated", include "Re-simulate" button)

---

### 4.7 Simulation Result (`/app/sim/:simId`)
Reuse Tx detail UI 1:1 with differences:
- No "View on chain"
- Show "Simulated at time" + "Simulated against latest state"

---

### 4.8 Address Detail (`/app/address/:address`)
**Header**: Address chip + copy, Type badge (EOA/Contract/Smart Account), Quick stats (ETH balance, Tx count, First/last seen)

**Tabs**: Overview, Transactions, Token Transfers (optional)
- If contract: "Contract" tab links to contract page

**Transactions Tab**: Table (tx hash, age, method, to/from direction, status, value), Filters (incoming/outgoing, failed only)

**Smart-account UX**: If EIP-4337 smart account, prominent link "View UserOperations" + show latest UserOps

---

### 4.9 Contract Detail (`/app/contract/:address`)
**Header**: Contract name (if verified) + address, Verified badge, Buttons ("Simulate function", "Copy ABI", "Copy bytecode hash")

**Tabs**: Overview (basic metadata), Code (source viewer or disassembly), ABI (JSON viewer), Events (optional index by signature)
- Later: Read/Write contract UI (post-MVP)

**Code Tab**: Multi-file viewer if verified, search within code

---

### 4.10 UserOperation Detail (`/app/userop/:userOpHash`)
**Header**: Status (Included/Dropped/Failed), UserOp hash (copy/share), Bundler tx hash link, Smart account address link, EntryPoint address link

**Tabs**:
| Tab | Content |
|-----|---------|
| Overview | Basic info |
| Lifecycle Trace | UserOp-centric explanation (Validation, Execution, Paymaster) with links to debugger |
| Bundler Tx | Embedded tx detail summary |
| Debugger | Anchored at bundler tx with filter "focus on this UserOp" |

---

## 5) Local-first + Sync UX

### Sync Model (user-facing)
- Assume "latest"; don't require users to pick blocks
- Long-poll updates drive "new blocks available" badge and background refresh

### UI Elements
- Top bar: Online/offline state
- Near blocks list: "Live" + pulsing dot when streaming
- On reconnect after gap: toast "Catching up..." then "Updated" (or silent)

### Local Cache + Eviction (UI-visible)
- Storage: IndexedDB for page payloads + debugger artifacts; Cache Storage for assets
- Eviction: LRU by size + age; surface "Cache cleared" toast when a page is evicted
- Staleness: subtle badge on cached pages ("Cached", "Stale") with last-updated time

---

## 6) Error/Empty States

| State | Treatment |
|-------|-----------|
| Missing tx | "Not found" + suggestions |
| RPC unavailable | "Network error" + retry |
| ABI not found | "Contract not verified; showing raw" |
| Source missing | Show disassembly in debugger source pane |
| Large trace | Warn + default to calls-only |

---

## 7) MVP UI Cutline

### Must Design Now
- App shell, Dashboard, Blocks list/detail, Tx detail (tabs), Debugger, Simulate form, Sim result, Address, Contract, UserOp
- Component library: tables, tabs, panels, chips, code viewer, JSON viewer, trace tree, debugger panes, toolbar

### Can Be Sketched Later
- Gas profiler
- UGC/comments
- Advanced contract read/write

---

## 8) Deliverables

### Component Library
Tokens + reusable components

### Page Mocks (desktop + mobile)
- Dashboard
- Blocks list + block detail
- Tx detail (overview/trace/events/state)
- Debugger
- Simulate + sim result
- Address + contract
- UserOp detail

### Interaction Notes Per Page
- Loading/skeletons
- Error states
- Offline states
- Large trace virtualization behavior

### Clickable Prototype
search -> tx -> debugger -> jump to revert -> back
