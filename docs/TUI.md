# TUI Strategy Document

## Purpose

Terminal UI (TUI) version of the web app for faster iteration. The TUI acts as a rapid prototyping environment where features are scaffolded, tested, and validated before being upstreamed to the web app.

## Technology

**OpenTUI** - TypeScript TUI library from sst/opentui
- `@opentui/core` - Imperative API, Zig-powered renderer
- `@opentui/solid` - SolidJS reconciler (matches web app's framework)
- Yoga layout engine (CSS Flexbox-like)
- Tree-sitter syntax highlighting built-in

**Reference**: Clone `github.com/sst/opentui` to `opentui-ref/` (gitignored)

## Package Structure

```
packages/
  tui/                    # TUI app package
    src/
      index.tsx           # Entry point
      app.tsx             # Main app component
      components/         # Reusable TUI components
        common/           # Shared primitives
        explorer/         # Block/tx list views
        tx/               # Tx detail views
        debugger/         # 4-panel debugger
        sim/              # Simulation forms
        address/          # Address/contract views
        userop/           # EIP-4337 views
      lib/                # Shared logic (reuse from app/)
      views/              # Full-screen view compositions
    bunfig.toml           # Bun config with preload
    tsconfig.json         # JSX config for Solid
    package.json
```

## Feature Mapping

### Explorer (prompts 11)
| Web Component | TUI Equivalent |
|--------------|----------------|
| BlocksTable | `<select>` list with scroll |
| TxsTable | `<select>` list with scroll |
| Dashboard | Split box layout |

### Tx Detail (prompt 12)
| Web Component | TUI Equivalent |
|--------------|----------------|
| TxHeader | `<box>` with status + hash |
| TxTabs | `<tab_select>` component |
| TxOverview | `<text>` + formatted fields |
| TxTrace | `<scrollbox>` + tree rendering |
| TxEvents | `<scrollbox>` + list |
| TxStateChanges | `<scrollbox>` + diff view |

### Debugger (prompt 14)
| Web Component | TUI Equivalent |
|--------------|----------------|
| 4-panel layout | 2x2 `<box>` grid with flex |
| ExecutionTrace | `<scrollbox>` + `<select>` for steps |
| SourceCode | `<code>` with line numbers |
| CallStack | `<select>` list |
| StepDetails | `<text>` formatted |
| Keyboard nav | Built-in (j/k/o/u/r) |

### Simulation (prompt 15)
| Web Component | TUI Equivalent |
|--------------|----------------|
| SimForm | `<input>` + `<select>` fields |
| ContractSelector | `<input>` with validation |
| FunctionInputs | Dynamic `<input>` list |
| StateOverrides | `<textarea>` JSON editor |

### Address/Contract (prompt 16)
| Web Component | TUI Equivalent |
|--------------|----------------|
| AddressHeader | `<box>` + `<text>` |
| AddressTxList | `<scrollbox>` + `<select>` |
| ContractCode | `<code>` with file tabs |
| ContractABI | `<scrollbox>` + JSON |

### UserOp (prompt 17)
| Web Component | TUI Equivalent |
|--------------|----------------|
| UserOpHeader | `<box>` + `<text>` |
| UserOpLifecycle | Vertical `<box>` steps |
| BundlerTxLink | `<text>` with action |

## Key Components to Build

### Common Primitives
```tsx
// AddressChip - clickable address display
<box><text fg="#58A6FF">{truncate(address)}</text></box>

// HashDisplay - copyable hash
<text>{hash}</text>

// StatusBadge - success/failed/pending
<text fg={status === 'success' ? '#22c55e' : '#ef4444'}>{status}</text>

// KeyValue - label: value pair
<box flexDirection="row">
  <text fg="#888">{label}:</text>
  <text>{value}</text>
</box>
```

### Layout Helpers
```tsx
// TwoColumn - side by side panels
<box flexDirection="row" width="100%" height="100%">
  <box flexGrow={1}>{left}</box>
  <box width={30}>{right}</box>
</box>

// TabContainer - tab_select + content
<box flexDirection="column">
  <tab_select options={tabs} />
  <box flexGrow={1}>{children}</box>
</box>
```

## Keyboard Navigation

Global:
- `q` / `Ctrl+C` - quit
- `?` - help modal
- `/` - search
- `Tab` - cycle focus
- `Esc` - back/cancel

Lists:
- `j/k` or arrows - navigate
- `Enter` - select
- `g/G` - top/bottom

Debugger:
- `j/k` - step forward/back
- `o` - step over
- `u` - step out
- `r` - jump to revert

## Data Flow

TUI reuses web app's lib/ where possible:
- `lib/api.ts` - fetch wrappers (need TUI-compatible fetch)
- `lib/debugger-state.ts` - step navigation logic
- `lib/sim-store.ts` - simulation persistence (IndexedDB -> file-based for TUI)

RPC calls:
- Direct to Alchemy (dev mode)
- Through worker proxy (when deployed)

## Development Workflow

1. **TUI First**: Implement feature in TUI for fast iteration
2. **Validate**: Test all states, keyboard nav, edge cases
3. **Upstream**: Port validated logic/patterns to web app
4. **Keep Sync**: TUI stays usable for quick debugging

## Commands

```bash
# Dev
pnpm --filter tui dev

# Build
pnpm --filter tui build

# Run built binary
./packages/tui/build/devtool
```

## Dependencies

```json
{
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
    "module": "esnext"
  }
}
```

## bunfig.toml

```toml
preload = ["@opentui/solid/preload"]

[run]
bun = true
```

## Open Questions

1. **State persistence** - IndexedDB unavailable, use SQLite via bun:sqlite?
2. **Fetch** - Use native Bun fetch, mock for offline?
3. **Shared code** - How much lib/ can be directly imported?
