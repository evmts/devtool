# Contributing

Guidelines for contributing to the Base Explorer project.

## Development Setup

```bash
# Install dependencies
pnpm install

# Start development server (all workers + app)
pnpm dev

# Run checks
pnpm typecheck
pnpm lint
pnpm test
```

## Commit Guidelines

### Atomic Commits
Make the smallest possible commit that represents a complete change. Each commit should:
- Do one thing
- Be independently buildable
- Have a clear, specific message

### Commit Format
```
<emoji> <type>(<scope>): <description>

[optional body]

Co-Authored-By: Claude <noreply@anthropic.com>
```

### Types
| Type | Emoji | Use |
|------|-------|-----|
| feat | ✨ | New feature |
| fix | 🐛 | Bug fix |
| refactor | ♻️ | Code restructure |
| docs | 📝 | Documentation |
| chore | 🔧 | Maintenance |
| test | ✅ | Tests |
| perf | ⚡ | Performance |

### Examples
```bash
# Good
git commit -m "feat(app): add block detail page"
git commit -m "fix(worker-rpc): handle rate limit correctly"
git commit -m "refactor(shared): simplify cache key generation"

# Bad
git commit -m "updates"
git commit -m "fixed some stuff"
git commit -m "wip"
```

## Git Notes Workflow

Every commit touching production code should have a git note with the prompt that led to the change:

```bash
# After committing
git notes add -m "prompt: <the user prompt that led to this change>"
```

This helps track the reasoning behind changes.

## Codex Review Process

After each commit, Codex reviews the changes. If feedback is provided:

1. Read the review file in `reviews/<commit-hash>.md`
2. Address ALL feedback immediately
3. Commit the fix (or amend if appropriate)
4. Delete the review file
5. Add git note with codex review content:
   ```bash
   git notes add -m "codex-review: <paste review content>"
   ```

If the review says "LGTM", no action needed.

## Prompt-Driven Development

Features are implemented via sequential prompts in `prompts/<index>-<name>.md`.

### Finding Current Work
Scan prompts directory for the first prompt with incomplete status checklist. That's where to resume.

### Prompt Structure
Each prompt has:
- Status checkboxes for phases
- Objective
- Research phase requirements
- Task list
- Files to create/modify
- Test cases
- Verification criteria

### Post-Completion
After completing a prompt:
1. Mark all checkboxes
2. Review previous prompts for issues
3. Update future prompts if context changed

## Code Style

### TypeScript
- Use branded types from @devtool/shared
- No `any` types
- Prefer explicit return types for public functions
- Use Zod for runtime validation at boundaries

### File Organization
- One responsibility per file
- Flat folder structures preferred
- Group by feature, not by type

### Testing
- Prefer E2E tests with Playwright
- Use real RPC keys in E2E (pin to known tx hashes)
- Unit test pure functions only
- Tests go in `__tests__/` directories

### Comments
- Only where logic isn't self-evident
- Don't add comments to code you didn't change
- No file-level boilerplate comments

## Security

- Never commit secrets to git
- Use `.dev.vars` for local development (gitignored)
- Use `wrangler secret put` for staging/prod
- Validate all inputs at API boundaries
- Use parameterized queries for IndexSupply

## Pull Requests

1. Branch from main
2. Make atomic commits with proper messages
3. Ensure all checks pass
4. Include summary in PR description
5. Address review feedback promptly
