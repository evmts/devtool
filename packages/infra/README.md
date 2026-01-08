# Infrastructure (Alchemy)

Infrastructure-as-code for Cloudflare Workers using Alchemy (https://alchemy.run).

## Structure

```
packages/infra/
  alchemy.run.ts      # Alchemy app + worker resources
  envs/               # Legacy Terraform (deprecated)
  modules/            # Legacy Terraform (deprecated)
```

## Prerequisites

1. Node.js >= 20
2. pnpm
3. Cloudflare auth (run `pnpm dlx alchemy login` or set `CLOUDFLARE_API_TOKEN`)
4. `ALCHEMY_PASSWORD` for encrypting secrets in Alchemy state

## Required Environment Variables

```
ALCHEMY_PASSWORD=change-me
JSON_RPC_URL=https://base-mainnet.g.alchemy.com/v2/YOUR_API_KEY
AUTH_SECRET=...
```

Optional:

```
BASESCAN_API_KEY=...
ALLOWED_ORIGIN=https://your.domain
```

## Build (Astro app)

The app worker expects a prebuilt `packages/app/dist` bundle:

```bash
pnpm --filter @devtool/app build
```

## Deploy

From repo root:

```bash
pnpm dlx alchemy deploy --cwd packages/infra --stage dev
pnpm dlx alchemy deploy --cwd packages/infra --stage staging
pnpm dlx alchemy deploy --cwd packages/infra --stage prod
```

On the first migration, use `--adopt` to attach to existing Workers:

```bash
pnpm dlx alchemy deploy --cwd packages/infra --stage prod --adopt
```

## Dev

```bash
pnpm dlx alchemy dev --cwd packages/infra --stage dev
```

## Destroy

```bash
pnpm dlx alchemy destroy --cwd packages/infra --stage dev
```

## Notes

- Worker names keep the existing suffix pattern: `devtool-<name>-<stage>` except prod.
- Secrets are provided at deploy time (no `wrangler secret put` step).
- Alchemy encrypts secrets in `.alchemy/` using `ALCHEMY_PASSWORD`.

## Legacy Terraform (Deprecated)

Terraform files remain in `packages/infra/envs` and `packages/infra/modules` for reference only.
