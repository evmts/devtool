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

### Visual Design System

#### Color Palette (OKLch)
Premium dark theme using perceptually uniform OKLch color space:

```css
/* Backgrounds */
--color-background:       oklch(0.13 0.01 260);  /* Deep dark base */
--color-surface:          oklch(0.17 0.01 260);  /* Card/panel bg */
--color-surface-elevated: oklch(0.20 0.01 260);  /* Hover/elevated states */

/* Text */
--color-text-primary:     oklch(0.95 0.01 260);  /* Primary text (off-white) */
--color-text-secondary:   oklch(0.70 0.01 260);  /* Secondary text (medium gray) */
--color-text-muted:       oklch(0.50 0.01 260);  /* Muted text (light gray) */

/* Accent */
--color-accent:           oklch(0.70 0.18 220);  /* Primary accent (vibrant blue) */
--color-accent-hover:     oklch(0.75 0.20 220);  /* Hover state (lighter blue) */

/* Semantics */
--color-success:          oklch(0.72 0.19 145);  /* Success (green) */
--color-warning:          oklch(0.80 0.18 85);   /* Warning (amber) */
--color-error:            oklch(0.65 0.20 25);   /* Error (red) */

/* Borders */
--color-border:           oklch(0.25 0.01 260);  /* Default border */
--color-border-hover:     oklch(0.35 0.01 260);  /* Hover border */
```

#### Typography
| Usage | Font | Weights |
|-------|------|---------|
| UI text | Inter | 400, 500, 600, 700 |
| Code/addresses/hashes | JetBrains Mono | 400, 500 |

Font loading via Google Fonts or @fontsource packages with `font-display: swap`.

#### Spacing Scale (4px base)
```
--space-1: 4px    --space-2: 8px    --space-3: 12px
--space-4: 16px   --space-5: 20px   --space-6: 24px
--space-8: 32px   --space-10: 40px  --space-12: 48px
```

#### Border Radius
```
--radius-sm: 4px   --radius-md: 8px   --radius-lg: 12px   --radius-xl: 16px
```

#### Transitions
```
--transition-fast: 150ms ease    /* Micro-interactions */
--transition-base: 200ms ease    /* Standard transitions */
--transition-slow: 300ms ease    /* Complex animations */
```

#### Background Effects
- Radial gradient at top-left corner (blue tint, 5% opacity)
- Radial gradient at bottom-right corner (purple tint, 5% opacity)
- SVG noise overlay (2% white opacity) for texture
- Applied to body/root element

#### Elevation Levels
| Level | Usage | Style |
|-------|-------|-------|
| 0 | Page background | `--color-background` |
| 1 | Cards, panels | `--color-surface` |
| 2 | Hover, dropdowns | `--color-surface-elevated` |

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

### Loading States

#### Multi-step Loading (LoadingStepper)
For operations with distinct phases, show animated stepper:
```
[●] Loading artifact     → [✓] Loading artifact
[ ] Fetching chain state →  [●] Fetching chain state
[ ] Executing locally    →  [ ] Executing locally

Progress: ████████░░░░░░░░ 45%
```
- Icons: spinner (in-progress), checkmark (complete), circle (pending)
- Progress bar below steps
- Percentage display

#### Single Loading
- Spinner icon in accent color
- Status text below (optional)
- Used for quick operations

### Copy-to-Clipboard Feedback
1. User clicks copy button
2. Button text changes to "Copied!" with checkmark icon
3. After 2000ms, reverts to original state
4. Apply to: addresses, hashes, JSON, calldata, SimLinks

### Button States
| State | Primary Button | Secondary Button |
|-------|----------------|------------------|
| Default | Solid accent bg | Outlined with border |
| Hover | Lighter accent bg | Brighter border |
| Active | Slightly darker | Slightly darker border |
| Disabled | 50% opacity | 50% opacity |
| Loading | Spinner icon, disabled | Spinner icon, disabled |

### Focus States
- 2px accent outline with 2px offset
- Applied to: buttons, inputs, links, tabs, interactive elements
- Visible only on keyboard focus (`:focus-visible`)

### Tab Interactions
- Underline indicator on active tab (accent color)
- Color transition on hover (200ms)
- Instant content switch (no animation)
- Tab count badges where applicable: "Events (5)"

### Table Row Interactions
- Hover effect: `background: var(--color-surface-elevated)`
- Subtle border between rows (divide-y pattern)
- Cursor: pointer for clickable rows
- Click navigates to detail page

### Empty States
Display designed cards when no data:
```
┌────────────────────────────────┐
│          [Icon]                │
│                                │
│      No warnings found         │
│  This simulation looks safe    │
└────────────────────────────────┘
```
- Icon relevant to context
- Clear message
- Optional action hint

---

## 3.5) Simulation UX Patterns

### Simulation Input Auto-Detection
Single textarea accepts 5 input formats with live detection:

| Format | Detection Pattern | Preview Label |
|--------|-------------------|---------------|
| Tx hash | `0x` + 64 hex chars | "Transaction Hash" |
| Signed RLP | RLP prefix (`0x02`, `0xf8`, etc.) | "Signed Transaction" |
| JSON-RPC params | Valid JSON with `to`/`data` | "JSON-RPC Transaction" |
| Calldata + address | Address + calldata fields | "Contract Call" |
| Raw hex | `0x` + arbitrary hex | "Raw Calldata" |

### Input Preview Card
When input is detected, show preview:
```
┌────────────────────────────────┐
│ ✓ Ready: JSON-RPC Transaction  │
├────────────────────────────────┤
│ To:    0x1234...5678           │
│ From:  0xabcd...ef01 (optional)│
│ Value: 0.5 ETH                 │
│ Data:  0xa9059cbb... (4 bytes) │
└────────────────────────────────┘
```

### Example Chips
Quick-load buttons below textarea:
- `Swap` - Uniswap V3 swap transaction
- `Approve` - ERC20 token approval
- `Transfer` - ETH transfer

### Advanced Options Accordion
Collapsible section containing:
- Sender address override
- Block number pin (hidden from UI per product decision, but available)
- RPC source selection
- Performance mode toggle

### Simulation Results Layout

#### Status Banner
```
┌──────────────────────────────────────────────────┐
│ ✓ Simulation: Success    Gas: 21,000 / 100,000  │
└──────────────────────────────────────────────────┘
```
Or on failure:
```
┌──────────────────────────────────────────────────┐
│ ✗ Simulation: Reverted   Reason: ERC20: insufficient │
└──────────────────────────────────────────────────┘
```

#### Summary Grid (3-column desktop, stacked mobile)
```
┌─────────────────┬─────────────────┬─────────────────┐
│   Net Effect    │    Approvals    │    Warnings     │
├─────────────────┼─────────────────┼─────────────────┤
│ +1,000 USDC     │ USDC approved   │ ⚠ High gas      │
│ -0.5 ETH        │ to 0x1234...    │                 │
│                 │ [Unlimited]     │                 │
└─────────────────┴─────────────────┴─────────────────┘
```

#### Token Badges
| Badge | Color | Usage |
|-------|-------|-------|
| `[Unlimited]` | Amber/warning | Unlimited token approval |
| `[New Spender]` | Blue/info | First-time approval to address |
| `[+100 USDC]` | Green/success | Tokens received |
| `[-0.5 ETH]` | Red/error | Tokens sent |

#### Action Bar
```
[Copy SimLink] [Copy JSON] [Download] [Connect Wallet]
```
- Copy buttons show "Copied!" feedback
- Download exports simulation JSON
- Connect Wallet allows re-simulation with connected account

#### Warning Callouts
Severity-colored cards:
- 🔴 Error (red border): "Transaction will revert"
- 🟡 Warning (amber border): "High gas usage", "Unlimited approval"
- 🔵 Info (blue border): "First interaction with contract"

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
- Show source map status: Compiling / Ready / Unverified (badge)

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

**Source Mapping & Multi-Contract Context**:
- Current frame drives which contract source is shown (call stack selection)
- Frame headers show `ContractName@Address` + file:line if available
- When stepping into inner calls, source panel auto-switches contract context
- If solc compile is pending, show inline "Compiling sources…" indicator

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
