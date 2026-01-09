# CLAUDE.md

## Communication Style

Be maximally concise. Information-dense. Token-efficient. Sacrifice grammar if needed. No fluff. No filler. Direct answers only.

---

## Git Workflow (CRITICAL)

### After Every Change
1. Make smallest possible atomic commit
2. Use emoji prefix: `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`, etc
3. Add git note with original prompt that led to change:
   ```bash
   git notes add -m "prompt: <the user prompt>"
   ```

### Handling Codex Reviews
When `reviews/<hash>.md` appears after commit:
1. Read the review
2. Address all feedback immediately
3. Delete the review file
4. Amend or new commit with fix
5. Add git note containing the codex review:
   ```bash
   git notes add -m "codex-review: <paste review content>"
   ```

### Commit Format
```
<emoji> <type>(<scope>): <description>

Co-Authored-By: Claude <noreply@anthropic.com>
```

### Review File Priority
- `.critical.md` reviews (typecheck/lint failures, security issues) - MUST fix first
- Regular `.md` reviews - fix before new work

---

## Ralph - Automated Development Loop

Ralph is an autonomous development agent that runs in a loop, finding and executing the smallest logical piece of work.

### Running Ralph
```bash
# Run indefinitely (Ctrl+C to stop)
bun scripts/ralph.ts

# Run with timeout
bun scripts/ralph.ts --timeout 60

# Run with eager memory loading
bun scripts/ralph.ts --remember
```

### How It Works
1. Check for `.critical.md` reviews → fix one
2. Check for regular `reviews/*.md` → fix one
3. Otherwise → find smallest piece of work from `prompts/status.md`
4. Execute, commit, sleep 5 minutes, repeat

### Key Files
- `prompts/status.md` - What needs doing (manually maintained, only incomplete items)
- `prompts/memory.md` - Short-term context for future ralphs (max 20 entries)
- `.claude/commands/ralph.md` - The prompt each loop executes
- `scripts/ralph.ts` - The outer while loop runner
- `scripts/memory.ts` - Memory management (`bun scripts/memory.ts "your memory"`)

### Writing Memories
When you discover something useful for future agents:
```bash
bun scripts/memory.ts "IndexSupply returns max 100 items per page"
```
Memories auto-evict when >20 entries.

### Git Notes
Ralph automatically adds session transcripts to git notes on successful commits.

---

## Project Overview

A Base-first, local-first block explorer with Tenderly-class simulation and step debugging, built on Tevm. The app runs as a PWA with aggressive caching and offline support, using Cloudflare Workers as the backend.

**Key docs**:
- `docs/PRD.md` - Product requirements
- `docs/DESIGN.md` - UI design spec
- `docs/ARCHITECTURE.md` - Engineering architecture
- `docs/TUI.md` - TUI strategy and feature mapping

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Astro (SPA mode) + Solid.js |
| TUI | OpenTUI (@opentui/solid) + Bun |
| Backend | Cloudflare Workers (no Pages) |
| EVM Execution | Tevm (browser + Cloudflare) |
| State/Cache | Service Worker + Cloudflare edge cache |
| Data | IndexSupply (logs/txs/blocks), Alchemy (RPC), whatsabi (verified contracts) |
| IaC | Alchemy (TypeScript-native) |
| Package Manager | pnpm (monorepo) |
| Language | TypeScript (Zig only if required) |
| Linting | Biome |
| Testing | Vitest (unit), Playwright (E2E) |

---

## Key References

Before implementing, read:
- **Tevm**: https://tevm.sh/llms.txt
- **Voltaire**: https://voltaire.tevm.sh/llms.txt
- **OpenTUI**: Clone `github.com/sst/opentui` to `opentui-ref/` for reference

Follow conventions from these docs for Tevm API usage, types, and patterns.

---

## Package Structure

```
packages/
  app/                  # Astro SSR app worker
  tui/                  # Terminal UI (OpenTUI + Bun)
  worker-rpc/           # JSON-RPC gateway
  worker-sync/          # Long-poll sync + DO
  worker-block/         # Block processor
  worker-contracts/     # whatsabi fetch + cache
  worker-metrics/       # Analytics ingestion
  shared/               # Types, schemas, utilities
  e2e/                  # Playwright tests
  infra/                # Alchemy IaC
```

---

## Commands

```bash
# Install dependencies
pnpm install

# Dev server (all workers + app)
pnpm dev

# TUI dev (runs in terminal)
pnpm --filter tui dev

# TUI build (creates binary)
pnpm --filter tui build

# Typecheck
pnpm typecheck

# Lint
pnpm lint

# Unit tests
pnpm test

# E2E tests
pnpm test:e2e

# Deploy (staging)
pnpm deploy:staging

# Deploy (prod)
pnpm deploy:prod
```

---

## Conventions

### Git Commits
See "Git Workflow" section above. Use `/commit` command for automated commit creation.

### File Organization
- One responsibility per file
- Prefer flat folder structures
- Don't break up into functions unless reused
- Inline where reasonable

### Testing
- Prefer E2E testing with Playwright
- Use real RPC keys in E2E (pin to known tx hashes for determinism)
- Unit test pure functions only

### Code Style
- No unnecessary abstractions
- No over-engineering
- Don't add features not requested
- Don't add docstrings/comments to unchanged code
- Graceful degradation over error throwing

---

## Key Patterns

### Caching
- Browser: Service Worker caches storage slots, bytecode, balance
- Edge: Cloudflare Cache API for shared caching
- Cache key includes epoch (block-based versioning)

### Sync
- Long-poll `/sync/blocks?cursor=N`
- Returns blocks + write-set (addresses that changed)
- Client invalidates cached slots per-address (coarse)

### Tevm Execution
- Runs in Web Worker (browser) to avoid blocking UI
- Fetches state through Service Worker -> `/rpc/8453`
- Produces: call tree, step trace, events, state diff

### Auth
- App worker mints short-lived token
- Token required for `/rpc`, `/sync`, `/contracts`
- Rate limiting per token + IP

---

## Environment Variables

### Dev (`.dev.vars`, gitignored)
```
JSON_RPC_URL=https://base-mainnet.g.alchemy.com/v2/YOUR_API_KEY
INDEXSUPPLY_API_KEY=...
```

### Staging/Prod
Injected via CI (`wrangler secret put`)

---

## Debugging Tips

### Large traces
- Default to calls-only view
- Enable full trace only when needed
- Virtualize trace rendering

### Offline issues
- Check Service Worker registration
- Check cache storage quotas
- Verify sync cursor state

### RPC issues
- Check token validity
- Check rate limits
- Verify method is in allowlist

---

## Important Constraints

1. **Base only** (chainId 8453) for MVP
2. **No Pages** - use Cloudflare Workers directly
3. **Scoped RPC gateway** - never expose as public RPC
4. **IndexSupply server-side only** - never call from browser
5. **Latest only** - don't expose block pinning in UI
6. **Coarse invalidation** - per-address, not per-slot

---

## Prompt-Driven Development (CRITICAL)

All features implemented via sequential prompts in `prompts/<index>-<name>.md`.

### Finding Current Work
Agent auto-resumes from **first prompt with incomplete status checklist**. Scan prompts dir, find lowest index with unchecked items.

### Prompt Structure
```md
# <Phase Name>

## Status
- [ ] Research & Planning
- [ ] Implementation
- [ ] Testing
- [ ] Verification
- [ ] Review & Amend Previous Prompts

## Context
<Brief context from previous phases>

## Objective
<Single clear goal>

## Research Phase (ALWAYS FIRST)
1. Web search relevant docs (Tevm, CF Workers, Astro, etc.)
2. Plan: interfaces, files, test cases, corner cases
3. Define verification criteria
4. Update this prompt with findings

## Tasks
- [ ] Task 1...

## Files to Create/Modify
- `path/to/file.ts` - description

## Test Cases
- [ ] Test 1...

## Verification
- [ ] Manual verification steps
- [ ] No regressions

## Dependencies
- Requires: <previous prompts>
- Blocks: <future prompts>
```

### Research Phase Requirements
**Every prompt starts with research:**
1. **Web search** - Find latest docs, examples, best practices
2. **Interface planning** - Define types before implementation
3. **File planning** - Know exactly what files to create/modify
4. **Test planning** - Define test cases including edge cases
5. **Verification planning** - How to prove it works

### Post-Completion Review
After completing any prompt:
1. Re-read previous prompts
2. Check if current work revealed issues in prior phases
3. Amend previous prompts with learnings
4. Update future prompts if context changed
5. Document any gotchas discovered

### Prompt Dependencies
```
00-project-setup
  └─> 01-shared-types
        └─> 02-shared-utils
              └─> 03-infra-alchemy
                    ├─> 04-worker-rpc
                    ├─> 05-worker-contracts
                    ├─> 06-worker-sync
                    ├─> 07-worker-block
                    └─> 08-worker-metrics
                          └─> 09-app-shell
                                └─> 10-app-service-worker
                                      ├─> 11-app-explorer
                                      ├─> 12-app-tx-detail
                                      │     └─> 13-app-tevm-worker
                                      │           └─> 14-app-debugger
                                      └─> 15-app-simulation
                                            └─> 16-app-address-contract
                                                  └─> 17-app-userop
                                                        └─> 18-e2e-tests
                                                              └─> 19-polish

TUI Track (parallel to web app, for rapid prototyping):
27-tui-setup
  └─> 28-tui-explorer
        └─> 29-tui-tx-detail
              └─> 30-tui-debugger
                    └─> 31-tui-simulation
                          └─> 32-tui-address
                                └─> 33-tui-userop
```

### TUI Development Workflow

**TUI-first iteration**: When building new features:
1. Prototype in TUI for fast feedback (no browser, instant restart)
2. Test all keyboard nav, edge cases, data flows
3. Once validated, upstream patterns/logic to web app
4. Keep TUI in sync as reference implementation

**OpenTUI tips**:
- Use `<code>` for syntax-highlighted source (tree-sitter built-in)
- Use `<scrollbox>` for long lists (virtualized)
- Use `<select>` for navigable lists (j/k built-in)
- Use `<tab_select>` for tab interfaces
- Focus management: only one component focused at a time
- Keyboard: `renderer.keyInput.on("keypress", handler)`

**Bun-specific**:
- Use `bun:sqlite` for local persistence (replaces IndexedDB)
- Use `Bun.file()` for file I/O
- Direct fetch to Alchemy RPC (no SW needed)

---

## When in Doubt

1. Check `docs/ARCHITECTURE.md` for technical decisions
2. Check `docs/PRD.md` for product requirements
3. Check `docs/DESIGN.md` for UI expectations
4. Read Tevm and Voltaire llms.txt for API patterns
5. Check `prompts/` for current implementation state
