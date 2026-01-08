# Review: dafac38

**Commit:** dafac38f5511dd79eef48e07beb5154f78f1304d
**Message:** fix(app): address SW registration codex review
**Date:** 2026-01-08 13:01:49 UTC

## Feedback

The `dev` script backgrounds `pnpm watch:sw` with `&` and never stops it; when `astro dev` exits, the esbuild watcher keeps running. That leaves a dangling process and can cause multiple watchers on subsequent runs. Use a proper parallel runner (e.g., `concurrently`/`npm-run-all`) with kill-on-exit, or `pnpm -r --parallel` style to ensure both processes terminate together.
