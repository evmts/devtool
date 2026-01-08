---
allowed-tools: Bash(git status:*), Bash(git diff:*), Bash(git add:*), Bash(git commit:*)
argument-hint: [--dry-run] [--all]
description: Analyze git changes and create atomic conventional commits with emoji prefixes
model: claude-haiku-4-5-20251001
---

# Intelligent Git Commit Command

Analyze the current git repository state and create atomic, conventional commits with emoji prefixes. Automatically filter out temporary/debug files and group related changes logically.

## Instructions

1. **Analyze Repository State**

   - Run `git status --porcelain` to see all changes
   - Run `git diff --cached` to see staged changes
   - Run `git diff` to see unstaged changes
   - Show a summary of what files have changed

2. **Filter Temporary Files**
   Unless `--all` is specified in $ARGUMENTS, automatically exclude these patterns:

   - Files starting with `test_`, `debug_`, `temp_`
   - Files ending with `.tmp`, `.log`, `.bak`, `.swp`, `.swo`, `~`
   - IDE directories: `.vscode/`, `.idea/`, `.vs/`
   - Build artifacts: `node_modules/`, `dist/`, `.wrangler/`, `.astro/`
   - OS files: `.DS_Store`, `Thumbs.db`

   Explain what files were filtered out and why.

3. **Group Changes Logically**
   Group files into logical atomic commits based on:

   - **App**: `packages/app/` files
   - **Worker RPC**: `packages/worker-rpc/` files
   - **Worker Sync**: `packages/worker-sync/` files
   - **Worker Block**: `packages/worker-block/` files
   - **Worker Contracts**: `packages/worker-contracts/` files
   - **Worker Metrics**: `packages/worker-metrics/` files
   - **Shared**: `packages/shared/` files
   - **E2E Tests**: `packages/e2e/` files
   - **Infrastructure**: `packages/infra/` files, terraform files
   - **Documentation**: `.md` files, `docs/` files
   - **Claude Code**: `.claude/`, `CLAUDE.md` files
   - **Config**: root config files (`package.json`, `tsconfig.json`, `biome.json`, etc.)
   - **Miscellaneous**: Everything else

4. **Determine Commit Types**
   For each group, analyze and determine the appropriate conventional commit type:

   - **feat**: New features or functionality
   - **fix**: Bug fixes
   - **refactor**: Code refactoring without functional changes
   - **docs**: Documentation updates
   - **test**: Adding or updating tests
   - **chore**: Maintenance tasks, dependency updates
   - **style**: Code style/formatting changes
   - **perf**: Performance improvements
   - **build**: Build system changes
   - **ci**: CI/CD changes

5. **Create Atomic Commits**
   For each logical group:

   - Stage the files with `git add <files>`
   - Create a commit with this exact format:

   ```
   {type}({scope}): {description}

   Generated with [Claude Code](https://claude.ai/code)

   Co-Authored-By: Claude <noreply@anthropic.com>
   ```

   Where scope is the package/area name (e.g., `app`, `worker-rpc`, `docs`, `infra`).

6. **Dry Run Mode**
   If `--dry-run` is in $ARGUMENTS:
   - Show what commits would be made without executing them
   - List the files that would be included in each commit
   - Explain the reasoning for each commit type and grouping

## Examples of Good Commit Messages

- `feat(app): add transaction detail page with trace view`
- `fix(worker-rpc): handle timeout errors from Alchemy`
- `refactor(shared): simplify cache key generation`
- `docs: update architecture with sync model details`
- `test(e2e): add debugger flow tests`
- `chore: update dependencies`
- `perf(worker-sync): optimize block journal retention`

## Important Guidelines

- **Be atomic**: Each commit should contain related changes only
- **Be descriptive**: Commit messages should clearly explain what changed and why
- **Follow conventions**: Use conventional commit format with scope
- **Avoid temporary files**: Don't commit debug, test, or temporary files unless explicitly requested
- **Group logically**: Related changes should be in the same commit
- **Keep scope narrow**: Prefer multiple small commits over one large commit

## Safety Checks

Before creating any commits:

1. Verify no sensitive information (API keys, passwords, tokens) is being committed
2. Ensure build artifacts and temporary files are properly filtered
3. Check that test files are not mixed with production code changes
4. Confirm that each commit represents a logical, atomic change
5. **NEVER commit `.dev.vars`** or any file containing secrets
6. **NEVER commit `node_modules/`** or build outputs

Arguments: $ARGUMENTS
