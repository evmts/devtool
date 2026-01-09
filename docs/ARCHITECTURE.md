# Engineering Architecture Design Doc v0.1
## Base Explorer + Tevm Debugger (MVP)

**Scope**: Base (chainId=8453) only; Explorer + Tenderly-class simulate/replay/debug; local-first PWA; Cloudflare Workers (no Pages); IaC via Terraform; TS-first.

---

## 0) Goals, Constraints, Invariants

### Goals
- **Local-first feel**: browser behaves like "a Base node" (Tevm exec + cached state), Cloudflare is sync + cache + proxy
- **Tenderly parity core**: simulation + replay + call trace + events + state changes + step debugger with source mapping
- **Base-native**: EIP-4337 UserOperations first-class; CDP "smart accounts" = 4337
- **Fast**: minimize storage-slot waterfall; shared caching via Cloudflare; aggressive client caching

### Hard Constraints
| Constraint | Detail |
|------------|--------|
| Infra | Deploy only Cloudflare Workers (no Pages) |
| IaC | Alchemy (TypeScript-native IaC) provisions all infra; secrets via `alchemy.secret()`; state in `.alchemy/` |
| Language | All code TypeScript (Zig only if later required) |
| Package Manager | pnpm monorepo |
| Linting | Biome |
| Testing | Vitest unit tests; Playwright E2E w/ real RPC key |
| Data Sources | IndexSupply (server-side only), whatsabi (verified contracts), Alchemy (RPC) |

### Product Invariants (engineering implications)
- UI shows "latest" only (no user-facing block pin); internal pinning allowed for determinism
- "Latest" shown to users maps to `processedHead` (not raw upstream head)
- App must run offline: cached navigation + cached pages + cached artifacts
- Step debugger runs client-side (prefer off-main-thread) and works offline for cached artifacts
 - Root service worker scope `/`, PWA manifest scope `/app/`

---

## 1) System Overview

### Components

**Browser**:
- Astro app in SPA navigation mode (client router + SSR pages)
- Root Service Worker (scope `/`) for offline, caching, sync coordination
- Tevm execution in Web Worker to avoid blocking UI; fetches go through SW

**Cloudflare**:
| Worker | Route | Purpose |
|--------|-------|---------|
| app | `/app/*` | SSR HTML + assets; injects bootstrap config + auth token |
| rpc | `/rpc/:chainId` | Scoped JSON-RPC gateway to Alchemy; caching; method allowlist; rate limits |
| sync | `/sync/*` | Long-poll block stream + invalidation journal |
| block-processor | (DO leader + alarm) | Polls head, executes blocks with Tevm, emits write-sets |
| contracts | `/contracts/*` | Verified ABI/source fetch via whatsabi; caches results |
| metrics | `/m` | First-party analytics ingest to Analytics Engine |

**External**:
- Alchemy: upstream JSON-RPC
- IndexSupply: SQL for blocks/txs/logs (and EIP-4337 event queries)
- whatsabi: verified ABI/source acquisition

### High-level Diagram
```
Browser (Astro SPA + SW + Tevm Worker)
  |  /app/* (SSR + assets)
  |  /m (analytics)
  |  /sync/* (long-poll blocks+invalidation)
  |  /contracts/* (ABI/source)
  |  /rpc/8453 (JSON-RPC proxy + cache)
  v
Cloudflare Workers
  - app
  - sync + DO (BlockFeed)
  - rpc
  - contracts
  - metrics
  - block-processor (Tevm per block)
  v
External: Alchemy / IndexSupply / whatsabi
```

---

## 2) Repo & Package Layout

**Principles**: flat-ish, "one responsibility per package", TS-first, "one item per file" where reasonable.

```
packages/
  app/                  # Astro SSR app worker: /app/* + manifest + sw registration
  tui/                  # Terminal UI (OpenTUI + Bun) for rapid prototyping
  worker-rpc/           # /rpc/:chainId JSON-RPC gateway
  worker-sync/          # /sync/* HTTP endpoints + DO binding client
  worker-block/         # block processor entry (optional if all in DO)
  worker-contracts/     # /contracts/* (whatsabi fetch + cache)
  worker-metrics/       # /m ingestion to Analytics Engine
  shared/               # types, schemas, cache keys, auth, utilities
  e2e/                  # Playwright tests + fixtures
  infra/                # Alchemy IaC (alchemy.run.ts + state)
tools/
  scripts/              # dev orchestration, git-notes helpers
prompts/                # prompt files referenced in git notes
```

## 2.1) TUI Package

**Purpose**: Terminal UI for rapid feature prototyping without browser overhead. Uses same Solid.js patterns as web app.

**Technology**:
- OpenTUI (`@opentui/solid`) - Terminal rendering with Solid.js reconciler
- Bun runtime - Fast startup, native SQLite, TypeScript execution
- Tree-sitter syntax highlighting (built into OpenTUI)

**Structure**:
```
packages/tui/
  src/
    index.tsx           # Entry point
    app.tsx             # Main app with view routing
    components/         # TUI-specific components
      common/           # AddressChip, HashDisplay, StatusBadge, KeyValue
      explorer/         # BlocksList, TxsList, Dashboard
      tx/               # TxHeader, TxTabs, TxTrace
      debugger/         # 4-panel layout, step controls
      sim/              # SimForm, SimResult
      address/          # AddressHeader, AddressTxList
      contract/         # ContractCode, ContractABI
      userop/           # UserOpHeader, UserOpLifecycle
    views/              # Full-screen view compositions
    lib/                # State, RPC, keyboard handling
  bunfig.toml           # Bun config with @opentui/solid preload
  tsconfig.json         # JSX config for Solid
```

**Key Differences from Web App**:
| Aspect | Web App | TUI |
|--------|---------|-----|
| Rendering | Browser DOM | Terminal cells |
| Persistence | IndexedDB | bun:sqlite |
| Fetch | Service Worker | Direct Bun fetch |
| Tevm | Web Worker | Main thread (Bun is fast) |
| Layout | CSS Grid/Flex | Yoga (Flexbox-like) |

**Development Workflow**:
1. Prototype new feature in TUI (instant restart, keyboard-driven)
2. Validate all states and edge cases
3. Upstream validated patterns to web app
4. Keep TUI as reference implementation

**Required Repo Docs**:
- `AGENTS.md`: read Voltaire + Tevm llms.txt; follow conventions; how to run dev/test/deploy
- `CONTRIBUTING.md`: small commits + git notes process

**Dev Orchestration**
- Single command target (future `zig build dev`) should start Astro dev + Wrangler dev for workers + DO emulation + `.dev.vars` injection

**Git Notes (prompt capture)**
- Prompts stored in `prompts/`
- Each commit includes a git note with prompt file reference
- CI reminder if commits touch prod code without a prompt note

---

## 2.5) Frontend Dependencies

### Typography
| Font | Package | Usage |
|------|---------|-------|
| Inter | `@fontsource/inter` or Google Fonts | UI text (400, 500, 600, 700) |
| JetBrains Mono | `@fontsource/jetbrains-mono` or Google Fonts | Code, addresses, hashes (400, 500) |

Load fonts in BaseLayout.astro with `font-display: swap` for performance.

### Icons
- **Package**: `lucide-solid` (Solid.js compatible Lucide icons)
- **Sizes**: 20px for UI elements, 16px for inline icons
- **Style**: Consistent stroke width, minimal fills

### CSS Architecture
- **Design tokens**: `packages/app/src/styles/tokens.css` (OKLch colors, spacing, radii)
- **Global styles**: `packages/app/src/styles/global.css` (imports tokens, base styles)
- **Scoped styles**: Astro `<style>` blocks for component-specific styles
- **Solid.js**: Inline styles or CSS-in-JS where reactive styling needed

### Animation/Transitions
- Prefer CSS transitions over JS animations
- Use CSS variables for duration: `--transition-fast`, `--transition-base`, `--transition-slow`
- Respect `prefers-reduced-motion` media query

---

## 3) Core Data Planes

| Plane | Source | Usage |
|-------|--------|-------|
| **Explorer** (blocks/txs/logs/userops) | IndexSupply via CF Worker proxy | Lists, search (never from browser) |
| **State read** (Tevm execution) | `/rpc/8453` -> Alchemy | All eth_getStorageAt, eth_getCode, eth_getBalance, etc. |
| **Sync** (real-time) | `/sync/*` via DO | Long-poll blocks + invalidations |
| **Contract metadata** (decoding + source) | `/contracts/:chainId/:address` | whatsabi + cache |
| **Telemetry** | `/m` | Analytics Engine |

---

## 3.1) IndexSupply Query Layer (server-only)
**Rule**: client never sends raw SQL. All IndexSupply queries are templated and parameterized in Workers.

**Required query families**:
- blocks list + block detail
- tx list + tx detail (by block, by address)
- logs/events by address + topic
- UserOp events by entrypoint + userOpHash

## 4) "Latest" Semantics + Local-first Sync Model

### Key Model
- Browser keeps `cursor = lastBlockSeen`
- Browser keeps `epoch[address] = lastWriteBlockSeenForAddress` (coarse invalidation)
- Browser caches `slotValue(address, slot, epoch[address])`
- UI labels "latest" as `processedHead` and shows last synced time

### Long-poll Sync (stateless retry)

**Endpoint**: `GET /sync/blocks?cursor=<blockNumber>`

**Behavior**:
- If `cursor < processedHead`: return immediately with `[cursor+1..processedHead]`
- Else: hold request until new block processed or timeout (20-25s), then return (possibly empty)
- If cursor too old (beyond journal retention): return `reset=true` and current head; client clears caches

**Response Shape**:
```typescript
type SyncResponse = {
  head: number;               // latest processed block
  reset?: boolean;            // client must drop local state
  blocks?: BlockSummary[];    // consecutive blocks after cursor
  writes?: WriteSet[];        // invalidations keyed by block
};

type WriteSet = {
  block: number;
  addresses: `0x${string}`[]; // addresses written (coarse invalidation)
};
```

**Why Coarse Invalidation (MVP)**:
- Aligns with "invalidate huge chunks after gap" approach
- Keeps client state small and update logic simple
- Reduces waterfall by encouraging refetching through Cloudflare cache

---

## 5) Block Processor (Cloudflare-side Tevm per block)

**Implementation**: One Durable Object per chain (`BlockFeedDO(8453)`) as leader + journal + long-poll coordinator.

**DO Alarm Loop**:
1. Poll Alchemy `eth_blockNumber`
2. For each unseen block: fetch block + txs
3. Execute txs in Tevm (instrument writes only: SSTORE/code/balance)
4. Store: `BlockSummary`, `WriteSet(block, addresses[])`
5. Update `processedHead`
6. Resolve waiting long-polls

**Reorg Handling (MVP "crash-only")**:
- Detect mismatch via parent hash
- On reorg: set `reset=true` for clients, clear journal back to common ancestor, bump `reorgEpoch`

---

## 6) JSON-RPC Gateway Worker (`/rpc/:chainId`)

### Requirements
- Scoped (token required)
- Allowlist methods (MVP):
  - `eth_getStorageAt`, `eth_getCode`, `eth_getBalance`, `eth_getTransactionCount`
  - `eth_getTransactionByHash`, `eth_getTransactionReceipt`
  - `eth_blockNumber`, `eth_getBlockByNumber` (optional)
- Deny send/mempool methods: `eth_sendRawTransaction`, etc.

### Caching Model (coarse epochs)
Client includes epoch header: `X-Tevm-Epoch: <number>`

Cache key includes: `chainId + method + paramsHash + epoch`

No cache purges required; epoch change produces new key.

### Response Headers
- `X-Processed-Head: <blockNumber>`
- `X-Cache: HIT|MISS|BYPASS`

### Token Scoping
- App Worker mints signed token (JWT/HMAC), sets as cookie or in bootstrap JSON
- SW attaches token to `/rpc`, `/sync`, `/contracts` requests
- Rate limit: per token + per IP
- Token lifecycle: short-lived + silent refresh on app boot; SW retries once on 401

---

## 7) Contract Artifacts (`/contracts`)

**Endpoint**: `GET /contracts/:chainId/:address`

**Behavior**:
1. Fetch via whatsabi (ABI mandatory; source/sourcemap best-effort)
2. Cache: SW cache (local) -> Cloudflare edge cache (shared) -> R2 backing store (recommended)
3. TTL: long-lived with stale-while-revalidate; re-fetch on cache miss or explicit refresh

**Artifact Shape**:
```typescript
type ContractArtifact = {
  address: `0x${string}`;
  chainId: number;
  abi?: unknown;                     // JSON ABI
  sources?: Record<string, string>;  // filename -> source
  sourcemaps?: Record<string, string>;
  verified: boolean;
  fetchedAt: number;
};
```

**Usage**: function decode, event decode, custom error decode, debugger source panel

**Fallback**: no source => show disassembly

---

## 7.1) Source Map Compilation (client SW)

**Goal**: compile verified sources to produce runtime source maps for step debugger.

**Inputs**:
- ContractArtifact with `sources`, `compilerVersion`, and compile settings (from verified metadata)
- On-chain runtime bytecode hash (for verification)

**Flow**:
1. App fetches `/contracts/:chainId/:address` (whatsabi)
2. Service Worker caches artifacts and compiles verified sources with solc
3. SW stores a `SourceMapBundle` in IndexedDB keyed by `bytecodeHash + compilerVersion`
4. Debugger requests source maps via SW postMessage for all call-frame addresses
5. App/Tevm worker annotates trace steps with `SourceLocation`

**SourceMapBundle (client-only)**:
```typescript
type SourceMapBundle = {
  address: `0x${string}`;
  bytecodeHash: `0x${string}`;
  compilerVersion: string;
  contractName: string;
  sources: Record<string, string>;
  sourceList: string[];              // source index -> filename
  pcMap: Array<SourceLocation | null>; // pc -> SourceLocation
  compileStatus: 'ready' | 'mismatch' | 'error';
};
```

**PC → Source Mapping**:
1. Parse compiled `evm.deployedBytecode.object` into bytes
2. Build `pc → instructionIndex` by walking opcodes and skipping PUSH data
3. Parse `evm.deployedBytecode.sourceMap` (semicolon-separated, relative fields)
4. Resolve `instructionIndex → (start,length,sourceIndex,jump)`
5. Map to `SourceLocation` with line/column via precomputed line offsets

**Call Frame Context**:
- Track call frames from step trace using `depth` + `CALL/DELEGATECALL/STATICCALL/CALLCODE/CREATE/CREATE2` ops
- Derive callee address from stack for CALL-like ops
- For DELEGATECALL/CALLCODE, code address = target; storage context = caller
- For CREATE/CREATE2, map to init code if compiled; otherwise mark as unknown

**Failure Modes**:
- Missing sources/settings → compile skipped, fallback to disassembly
- Bytecode mismatch → mark `compileStatus = mismatch`, no source map
- Offline without cached solc version → skip compile, keep cached maps

---

## 8) Tevm Execution Placement (client-first)

### Runtime Split
**Web Worker** runs Tevm for:
- Replay tx
- Simulation
- Stepping
- Artifact generation (call tree, steps, state diff, logs)

**Service Worker** provides:
- Offline asset caching (Cache Storage) + cached page data/artifacts (IndexedDB)
- State read caching (slots/code/balance)
- Sync long-poll loop
 - Solc compile + sourcemap caching for debugger

### Artifact Contract (what UI consumes)
MVP must output:
- Execution summary: status, revert reason, gas used
- Call tree (calls-only view)
- Event list (decoded + raw)
- State changes (balances + storage writes; coarse OK)
- Step trace (for debugger; can be streamed/virtualized)
 - Source-mapped steps (optional; added after SW compile)

Keep one canonical schema in `packages/shared/schemas/*`.

---

## 9) EIP-4337 UserOperations (Base P0)

### Data Source
Use IndexSupply logs for EntryPoint `UserOperationEvent` (and related events).

Query by: `userOpHash` (topic1), sender/paymaster, tx_hash linkage.

### Discovery
- Search by `userOpHash` routes to `/app/userop/:hash`
- Bundler tx detail links to UserOp detail
- Smart account address page includes "UserOps" section

### UI Data Needs
- userOpHash, sender, paymaster, nonce, success, gasCost, gasUsed
- bundler tx hash + block/time
- entrypoint address/version

### Debugging Strategy
Debugger anchors at bundler tx, with filter mode: focus on calls/events attributed to this userOp.
MVP: linking + explanation > perfect slicing.

---

## 10) Observability & Analytics

### Product Analytics (adblock-resistant)
- Browser + server emit events to `POST /m`
- metrics worker writes to Analytics Engine (dataset per env)
- Event schema: `event, ts, sessionId, path, props` (keep props small)

### Operational Signals (must monitor)
- Block processor lag: `upstreamHead - processedHead`
- RPC gateway cache hit rate
- Error rates (5xx, upstream failures)
- Long-poll concurrency and timeouts

### Retention & Export
- Analytics Engine retention set per env (documented)
- Scheduled export (later) for long-term storage if needed

---

## 11) Infrastructure & Deployment (Alchemy IaC + CI)

### Environments
`dev` / `staging` / `prod` (separate keys, datasets, DO namespaces)

### Alchemy IaC
Uses [Alchemy](https://github.com/alchemy-run/alchemy) - TypeScript-native Infrastructure-as-Code.

**Why Alchemy:**
- Same language as codebase (TypeScript)
- No separate toolchain or DSL to learn
- State stored locally as JSON (versionable, inspectable)
- First-class Cloudflare Workers + DO support
- Embeddable - runs anywhere JS runs

**Resources Managed:**
- Workers (scripts, routes, bindings)
- Durable Object namespaces + bindings
- Analytics Engine dataset bindings
- (Optional) R2 buckets for artifacts

**Entry Point:** `packages/infra/alchemy.run.ts`
```typescript
import alchemy from "alchemy";
import { Worker, DurableObjectNamespace } from "alchemy/cloudflare";

const app = await alchemy("devtool", { stage: process.env.STAGE ?? "dev" });

const worker = await Worker("api", {
  name: `devtool-api-${app.stage}`,
  entrypoint: "./src/index.ts",
  bindings: { SECRET: alchemy.secret(process.env.API_KEY) },
  url: true,
});

await app.finalize();
```

### Secrets Strategy
- Secrets via `alchemy.secret(process.env.VAR)` - never stored in state
- **dev**: `.env` gitignored
- **staging/prod**: GitHub Actions secrets injected as env vars

### State Management
- State file: `.alchemy/state.json`
- Dev: can commit for reproducibility
- Staging/Prod: ephemeral in CI, or use remote storage

### CI Pipeline (per env)
1. biome + typecheck
2. vitest
3. build bundles (Astro, workers)
4. `pnpm deploy:${env}` (runs alchemy.run.ts)
5. playwright smoke (staging)

---

## 12) Testing

### Unit (Vitest)
- Cache key canonicalization
- Token verify/mint
- IndexSupply query builders (template safety)
- Sync journal window logic
- Trace navigation helpers (step over/out)

### E2E (Playwright, staging)
- search -> tx detail -> debugger jump to revert
- simulate -> sim result -> debugger
- userOp -> bundler tx link -> debugger
- offline mode smoke: load once online, toggle offline, revisit cached tx page renders

**Determinism**: use fixed tx hashes known to exist on Base; avoid asserting on rapidly changing lists.

### Accessibility Testing
- Playwright axe-core integration (`@axe-core/playwright`) for automated a11y checks
- Run accessibility audit on each page during E2E tests
- Manual VoiceOver testing for screen reader compatibility
- Keyboard-only navigation verification (tab through all interactive elements)
- Focus trap testing for modals and dialogs

---

## 13) Security / Abuse Controls (MVP must-haves)

| Control | Implementation |
|---------|----------------|
| Auth | `/rpc`, `/sync`, `/contracts` require token |
| Method allowlist | `/rpc` strict allowlist |
| Rate limits | Per-IP + per-token |
| CORS | Restricted to your origin |
| SQL safety | IndexSupply: only templated queries, no arbitrary SQL from client |
| Size limits | Request body limits (calldata, sim inputs) |

---

## 14) Performance Notes (critical path)

- Default trace view = calls-only; full opcode trace is virtualized + lazy
- Avoid storage waterfall:
  - SW caches aggressively
  - Future: add `prefetchCall` endpoint to return read-set/value bundle (post-MVP)
- SSR should only render: summary + calls-only trace skeleton; defer heavy Tevm execution to client worker

---

## 15) Open Decisions

| Decision | Options | Recommendation |
|----------|---------|----------------|
| Invalidation granularity MVP | per-address vs per-slot | per-address |
| Journal retention window | N blocks | 256 blocks; if older => client reset |
| Simulation persistence MVP | rerun-on-open vs store artifacts | store artifacts in R2 with TTL; re-run on miss |
