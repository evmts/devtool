# 27 TUI Setup

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Context
Web app features complete through prompt 19. TUI provides rapid prototyping environment using same Solid.js patterns with OpenTUI for terminal rendering.

## Objective
Bootstrap `packages/tui` with OpenTUI + Solid.js, basic app shell, keyboard nav framework.

## Research Phase
1. Clone `github.com/sst/opentui` to `opentui-ref/` if not present
2. Read `opentui-ref/packages/solid/README.md` for setup
3. Read `opentui-ref/packages/core/docs/getting-started.md` for API
4. Review `opentui-ref/AGENTS.md` for Bun conventions

## Tasks
- [ ] Create `packages/tui/package.json`
- [ ] Create `packages/tui/tsconfig.json` (jsx: preserve, jsxImportSource: @opentui/solid)
- [ ] Create `packages/tui/bunfig.toml` (preload @opentui/solid/preload)
- [ ] Create `packages/tui/src/index.tsx` (render entry)
- [ ] Create `packages/tui/src/app.tsx` (main app component)
- [ ] Create `packages/tui/src/components/common/` (AddressChip, HashDisplay, StatusBadge, KeyValue)
- [ ] Create `packages/tui/src/lib/keyboard.ts` (global key handler setup)
- [ ] Create `packages/tui/src/lib/store.ts` (SQLite-backed state, replaces IndexedDB)
- [ ] Create `packages/tui/src/lib/rpc.ts` (direct Alchemy fetch wrapper)
- [ ] Add scripts to package.json: dev, build
- [ ] Test: `pnpm --filter tui dev` runs and shows app shell

## Files to Create
```
packages/tui/
  package.json
  tsconfig.json
  bunfig.toml
  src/
    index.tsx
    app.tsx
    components/
      common/
        AddressChip.tsx
        HashDisplay.tsx
        StatusBadge.tsx
        KeyValue.tsx
    lib/
      keyboard.ts
      store.ts
      rpc.ts
```

## package.json
```json
{
  "name": "tui",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "bun run src/index.tsx",
    "build": "bun build:binary",
    "build:binary": "bun build ./src/index.tsx --compile --outfile=build/devtool"
  },
  "dependencies": {
    "@opentui/solid": "latest",
    "solid-js": "^1.8.0"
  },
  "devDependencies": {
    "bun-types": "latest"
  }
}
```

## tsconfig.json
```json
{
  "compilerOptions": {
    "jsx": "preserve",
    "jsxImportSource": "@opentui/solid",
    "strict": true,
    "moduleResolution": "bundler",
    "target": "esnext",
    "module": "esnext",
    "types": ["bun-types"]
  },
  "include": ["src/**/*"]
}
```

## bunfig.toml
```toml
preload = ["@opentui/solid/preload"]
```

## App Shell Structure
```tsx
// src/app.tsx
import { createSignal } from "solid-js"

type View = "explorer" | "tx" | "debugger" | "sim" | "address" | "userop"

export function App() {
  const [view, setView] = createSignal<View>("explorer")
  const [selectedHash, setSelectedHash] = createSignal<string | null>(null)

  return (
    <box flexDirection="column" width="100%" height="100%">
      {/* Header */}
      <box height={3} borderStyle="single" borderColor="#4ECDC4">
        <text>Base Explorer TUI | View: {view()} | q: quit | /: search | ?: help</text>
      </box>

      {/* Content area - swap based on view */}
      <box flexGrow={1}>
        {/* View components go here */}
      </box>

      {/* Status bar */}
      <box height={1} backgroundColor="#1e293b">
        <text fg="#888">Block: 12345678 | Synced</text>
      </box>
    </box>
  )
}
```

## Keyboard Framework
```tsx
// src/lib/keyboard.ts
import type { KeyEvent } from "@opentui/core"

type KeyHandler = (key: KeyEvent) => boolean // return true if handled

const globalHandlers: KeyHandler[] = []
const viewHandlers: Map<string, KeyHandler[]> = new Map()

export function addGlobalHandler(handler: KeyHandler) {
  globalHandlers.push(handler)
  return () => { /* remove */ }
}

export function addViewHandler(view: string, handler: KeyHandler) {
  if (!viewHandlers.has(view)) viewHandlers.set(view, [])
  viewHandlers.get(view)!.push(handler)
}

export function handleKey(key: KeyEvent, currentView: string): boolean {
  // Try view-specific handlers first
  for (const h of viewHandlers.get(currentView) ?? []) {
    if (h(key)) return true
  }
  // Then global handlers
  for (const h of globalHandlers) {
    if (h(key)) return true
  }
  return false
}
```

## SQLite Store
```tsx
// src/lib/store.ts
import { Database } from "bun:sqlite"

const db = new Database("devtool.db")

db.run(`
  CREATE TABLE IF NOT EXISTS cache (
    key TEXT PRIMARY KEY,
    value TEXT,
    expires INTEGER
  )
`)

db.run(`
  CREATE TABLE IF NOT EXISTS simulations (
    id TEXT PRIMARY KEY,
    input TEXT,
    result TEXT,
    created INTEGER
  )
`)

export function get(key: string): unknown | null {
  const row = db.query("SELECT value, expires FROM cache WHERE key = ?").get(key)
  if (!row) return null
  if (row.expires && row.expires < Date.now()) {
    db.run("DELETE FROM cache WHERE key = ?", key)
    return null
  }
  return JSON.parse(row.value)
}

export function set(key: string, value: unknown, ttlMs?: number) {
  const expires = ttlMs ? Date.now() + ttlMs : null
  db.run(
    "INSERT OR REPLACE INTO cache (key, value, expires) VALUES (?, ?, ?)",
    key, JSON.stringify(value), expires
  )
}
```

## Test Cases
- [ ] `bun run src/index.tsx` starts and renders
- [ ] App shell shows header, content, status bar
- [ ] `q` or `Ctrl+C` exits cleanly
- [ ] SQLite database created at `devtool.db`

## Verification
- [ ] TUI runs in terminal
- [ ] No errors on startup
- [ ] Keyboard input captured
- [ ] Clean exit on quit

## Dependencies
- Requires: None (parallel track)
- Blocks: 28-tui-explorer
