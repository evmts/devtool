# Product Requirements Document
## Base Explorer + Tevm Debugger (MVP)

## Summary
Base-first, local-first block explorer with Tenderly-class simulation + step debugger built on Tevm. Primary wedge: best-in-class debugging + DevX with Base ecosystem fit (EIP-4337 smart accounts, CDP patterns).

## Goals
- **Base-first dominance**: become default explorer linked from Base surfaces
- **Tenderly-parity debugging**: simulate/replay + trace + state diffs + step debugger with source integration
- **Local-first UX**: fast cold load, instant revisits, offline viewing, deterministic sync, seamless resync
- **Smart account first-class**: EIP-4337 UserOperations are not hidden behind tx hashes
- **Shareable**: links and exports that reproduce issues quickly

## Non-goals (MVP)
- Full Tenderly enterprise collaboration (RBAC, org projects, war rooms)
- Full monitoring/alerting suite
- Full multi-chain parity (Base is P0; others later)
- Perfect decoding of arbitrary storage layouts for unverified contracts
- Full gas flame charts (can be later)
- Creator coins (cut from MVP)

---

## Target Users / Personas

| Persona | Description | Primary Needs |
|---------|-------------|---------------|
| Base dApp developer | Debugging reverts, inspecting internal calls, validating state changes, reproducing prod issues | Fast trace, source-level debug, simulation |
| Protocol engineer/security researcher | Trace-heavy transactions, call trees, state diffs, contract/source inspection | Deep trace, state changes, verified source |
| Power user | Daily explorer usage | Speed, reliable search, clean UI, shareable links |

---

## Core User Journeys

### J1: Explore "what just happened" (real-time)
1. Open explorer, see latest Base blocks and key activity
2. Click block -> tx list -> tx detail
3. Real-time updates stream in; UI indicates synced to block N and offers "Update" when new blocks available

### J2: Debug a failed tx (post-mortem)
1. Paste tx hash -> open tx detail
2. Immediate: revert reason (decoded), call trace, events, state changes, jump to failure affordances
3. Enter debugger -> step through execution with source highlighting (if verified)

### J3: Simulate before sending
1. Choose contract+function (or raw calldata), set from/value/gas (latest only in UI)
2. Run simulation -> get same artifact set as real tx: trace, diffs, logs, gas
3. Iterate quickly (re-simulate)

### J4: Smart account (EIP-4337) flow comprehension
1. Paste UserOp hash or related tx hash
2. See UserOp lifecycle: entry point validation/execution, bundler tx linkage, paymaster sponsorship, fee breakdown
3. Debug at UserOp granularity, not only at bundler tx granularity

### J5: Offline / resume after gap
1. Open app offline: still loads shell + previously viewed pages
2. Shows "Last synced: block N at time T" and allows reading cached content
3. When online: resyncs via incremental block updates; UI refreshes

### J6: Share + reproduce
1. Share a link to tx/userOp/simulation/debug view
2. Export JSON artifacts for CI/test reproduction (optional in MVP; at least "copy link")

---

## Product Principles
- **Node-like determinism**: always show what block you're synced to; never silently mix states
- **Fast by default**: instant navigation, caching, optimistic UI, progressive reveal of heavy artifacts
- **Debugging-first**: prioritize debugger UX over non-critical explorer cosmetics
- **Base-native**: smart accounts, bundlers, paymasters treated as first-class objects
- **Local-first**: app is usable without network; network adds freshness and deep fetches
- **Latest-only UX**: users see a single "latest" view; internal pinning is allowed but never exposed

---

## Functional Requirements

### P0: Explorer fundamentals (Base-first)
- **Search**: tx hash, block number/hash, address, contract, token, UserOp hash (EIP-4337)
- **Core pages**:
  - Block list + block detail
  - Tx list + tx detail
  - Address page (EOA/contract)
  - Contract page (source/ABI if verified; bytecode if not)
  - Token page (at least ERC-20 basics; expand later)
- **Tx detail must include**:
  - Summary: status, block/time, from/to, gas used/limit, fee
  - Decoded call trace with nesting + collapse
  - Events list (decoded when possible; raw always available)
  - State changes (balances/nonce/storage where available)
  - Contracts involved list

### P0: Tenderly-class debugging core
- **Replay**: open any tx hash and produce full debugging artifacts
- **Simulate**:
  - Inputs: chain (Base default), from, to, value, calldata/function params, gas
  - Block context: latest only in UI (internal pinning allowed)
  - Optional advanced: state overrides (at least raw slot overrides via JSON)
- **Debugger UI**:
  - 4-panel layout (Tenderly-like):
    - Execution trace (calls/opcodes; filters)
    - Source code panel (if available) with current line highlight
    - Call stack / stack trace panel (call frames)
    - Call/opcode details panel (structured view)
  - Controls: next/prev, step over, step up/out; "jump to revert/failure"
  - Works for both real tx + simulations
  - If no source: opcode-first view remains usable
- **Source-mapped stepping (solc)**:
  - Compile verified sources client-side (Service Worker) using solc
  - Map EVM PC → source file/line per call frame (CALL/DELEGATECALL/etc)
  - Resolve and fetch inner-call contracts (whatsabi) for cross-contract stepping
  - Cache compiled sourcemap bundles by bytecode hash for offline reuse

### P0: Smart accounts (EIP-4337)
- Recognize and present:
  - UserOperation object as first-class entity
  - EntryPoint interactions (validation + execution)
  - Bundler tx that included the UserOp(s)
  - Paymaster usage (sponsored vs not)
- Discovery:
  - Search by UserOp hash
  - Link from bundler tx to UserOp detail
  - UserOp list on smart-account address pages
- UX expectations:
  - UserOp detail view that explains outcome clearly
  - Links between UserOp <-> bundler tx <-> inner calls/events/state changes
  - Debugger can focus on the UserOp slice (filter/anchor)

### P0: Verified contract ingestion + decoding
- Auto-fetch verified contract artifacts (ABI, source code + sourcemaps where possible)
- Must decode: function selectors -> names/args, event topics -> names/params, revert data
- Must gracefully degrade when unknown (raw hex + helpful labels)
- Capture compiler version + settings from verified sources to enable deterministic solc recompiles

### P0: Local-first / PWA behavior
- Installable PWA with app scope `/app/`
- Offline: app shell offline, previously visited key pages offline, clear "last synced block" indicator
- Local cache: persisted client storage with explicit eviction policy (LRU/size); stale data is labeled
- Sync: long-poll "next blocks" feed (stateless retry), incremental updates, "X new blocks available -> update" affordance

### P0: Sharing
- Stable URLs for: tx, block, address, contract, userOp, simulation result and debugger view
- "Copy link" everywhere (MVP)

### P1 (next)
- Comments/annotations on trace steps (local-first; later collaborative)
- Better state override UX (in-place "override and re-simulate")
- Lightweight gas breakdown (top calls by gas)
- Public share links for simulations (read-only)
- "Export JSON" and "copy curl" for sims/replays

### P2 (later)
- Full gas flame graph
- Breakpoints + watch expressions
- CI test generation (Foundry/Hardhat scaffold)
- Multi-chain expansion beyond Base
- Rich UGC (public labels, reputations, moderation)

---

## UX Requirements (MVP quality bar)
- **Navigation**: fast page-to-page transitions; feels SPA-like
- **Progressive loading**: show summary immediately; lazy-load heavy panels
- **Trace UX**: search within trace, filters (calls-only vs full), show/hide storage/logs ops, revert clearly marked, "jump to failure"
- **Clarity**: prefer decoded labels; raw always accessible; readable big numbers
- **Trust cues**: always show block context; mark data as cached/stale when appropriate

---

## UX Quality Bar (Production Polish)

### Visual Design Requirements
- Premium dark theme with perceptually uniform colors (OKLch color space)
- Professional typography: Inter (UI text) + JetBrains Mono (code/addresses/hashes)
- Consistent 4px spacing grid throughout
- Subtle depth effects: radial gradients at corners, noise texture overlay
- Smooth transitions (200-300ms) on all interactive elements
- Border radius standardization: 4px (small), 8px (medium), 12px (large)

### Loading & Feedback Requirements
- Animated step indicator for multi-step operations:
  - Step 1: "Loading artifact"
  - Step 2: "Fetching chain state"
  - Step 3: "Executing locally"
- Progress percentage display for long operations
- Copy-to-clipboard confirmation: "Copied!" text with checkmark, auto-reverts after 2s
- Button state feedback: disabled opacity (50%), loading spinner, hover/active states

### Simulation Input Requirements
- Smart input auto-detection supporting 5 formats:
  - Transaction hash (0x + 64 hex chars)
  - Signed RLP transaction
  - JSON-RPC params object
  - Calldata with address (to + data)
  - Raw hex calldata
- Live parsing preview showing detected fields (to, from, value, data)
- "Ready" status badge when input is valid and parseable
- Example chips for quick-load demos (Swap, Approve, Transfer)
- Collapsible advanced options accordion (sender override, block pin, RPC source)

### Simulation Results Requirements
- Summary grid layout (3 columns on desktop):
  - Net Effect: token transfers with +/- indicators
  - Approvals: token approval details with badges
  - Warnings: severity-colored warning callouts
- Token badges:
  - `[Unlimited]` - amber for unlimited approvals
  - `[New Spender]` - blue for first-time spender
  - `[+100 USDC]` - green for received tokens
  - `[-0.5 ETH]` - red for sent tokens
- Action bar: Copy SimLink, Copy JSON, Download, Connect Wallet
- Clear success/failure status banner with gas used/limit metrics

### Accessibility Requirements
- `data-testid` attributes on all interactive elements for E2E testing
- ARIA labels on all buttons and form inputs
- Focus ring styling: 2px accent outline with 2px offset
- Keyboard shortcuts documented and functional
- Screen reader announcements for state changes
- Skip-to-content link for keyboard navigation

### Empty State Requirements
- Designed empty state cards with helpful messaging
- Contextual fallbacks: "No warnings", "No events", "No approvals"
- Next action hints guiding users to productive actions

---

## Metrics / Analytics

### Core success metrics
| Metric | Description |
|--------|-------------|
| Explorer adoption | DAU/WAU, repeat visits, time in app |
| Debug utility | % of tx pages that enter debugger, simulation runs/day, replay runs/day, re-simulate iterations |
| Performance | Time to first meaningful content, time to debugger ready, cache hit rates |
| Base smart account coverage | UserOp pages viewed/day, UserOps decoded rate |

### Required event taxonomy (minimum)
- `page_view` (type: block/tx/address/contract/userop/sim)
- `search` (query type only)
- `debugger_open`, `debugger_step`, `jump_to_revert`
- `simulate_run`, `replay_run`, `resimulate_run`
- `offline_mode_enter`, `sync_catchup_start/end`

### Privacy / Safety
- Avoid collecting sensitive payloads by default
- Clear user messaging for any public sharing
- Protect against abuse (rate limits, scoped access)

---

## MVP Scope Definition (release criteria)
MVP is "ship" when all are true:
1. Base explorer pages exist (block/tx/address/contract) with fast navigation
2. Tx detail shows decoded call trace + events + state changes; revert reason surfaced
3. Debugger works (4 panels + stepping + jump to failure), for real tx and simulation
4. Simulation form exists; re-simulate flow exists
5. EIP-4337 UserOps are first-class and debuggable (at least via EntryPoint + bundler tx linkage)
6. App is installable; offline loads app and previously visited pages; sync catch-up works
7. Shareable deep links function reliably

---

## Key Risks / Constraints
| Risk | Mitigation |
|------|------------|
| Source availability varies | Graceful degradation (show disassembly) |
| Very large traces can overwhelm UI | Filtering + progressive rendering |
| Smart account UX is new to many | Clear labeling and explanations |
