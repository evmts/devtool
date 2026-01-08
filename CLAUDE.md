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

---

## Project Overview

A Base-first, local-first block explorer with Tenderly-class simulation and step debugging, built on Tevm. The app runs as a PWA with aggressive caching and offline support, using Cloudflare Workers as the backend.

**Key docs**:
- `docs/PRD.md` - Product requirements
- `docs/DESIGN.md` - UI design spec
- `docs/ARCHITECTURE.md` - Engineering architecture

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Astro (SPA mode) + Solid.js |
| Backend | Cloudflare Workers (no Pages) |
| EVM Execution | Tevm (browser + Cloudflare) |
| State/Cache | Service Worker + Cloudflare edge cache |
| Data | IndexSupply (logs/txs/blocks), Alchemy (RPC), whatsabi (verified contracts) |
| IaC | Terraform |
| Package Manager | pnpm (monorepo) |
| Language | TypeScript (Zig only if required) |
| Linting | Biome |
| Testing | Vitest (unit), Playwright (E2E) |

---

## Key References

Before implementing, read:
- **Tevm**: https://tevm.sh/llms.txt
- **Voltaire**: https://voltaire.tevm.sh/llms.txt

Follow conventions from these docs for Tevm API usage, types, and patterns.

---

## Package Structure

```
packages/
  app/                  # Astro SSR app worker
  worker-rpc/           # JSON-RPC gateway
  worker-sync/          # Long-poll sync + DO
  worker-block/         # Block processor
  worker-contracts/     # whatsabi fetch + cache
  worker-metrics/       # Analytics ingestion
  shared/               # Types, schemas, utilities
  e2e/                  # Playwright tests
  infra/                # Terraform
```

---

## Commands

```bash
# Install dependencies
pnpm install

# Dev server (all workers + app)
pnpm dev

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
              └─> 03-infra-terraform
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
```

---

## When in Doubt

1. Check `docs/ARCHITECTURE.md` for technical decisions
2. Check `docs/PRD.md` for product requirements
3. Check `docs/DESIGN.md` for UI expectations
4. Read Tevm and Voltaire llms.txt for API patterns
5. Check `prompts/` for current implementation state
