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
ALCHEMY_API_KEY=...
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

## When in Doubt

1. Check `docs/ARCHITECTURE.md` for technical decisions
2. Check `docs/PRD.md` for product requirements
3. Check `docs/DESIGN.md` for UI expectations
4. Read Tevm and Voltaire llms.txt for API patterns
