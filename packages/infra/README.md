# Infrastructure (Terraform)

Terraform modules for Cloudflare Workers infrastructure.

## Structure

```
infra/
  modules/
    worker/           # Generic worker module
    durable-object/   # DO binding configuration
    analytics/        # Analytics Engine binding
  envs/
    dev/              # Development environment
    staging/          # Staging environment
    prod/             # Production environment
```

## Prerequisites

1. Terraform >= 1.0
2. Cloudflare account with Workers enabled
3. API token with Workers permissions

## Setup

### 1. Create API Token

Create a Cloudflare API token with these permissions:
- Account: Workers Scripts:Edit
- Account: Workers R2 Storage:Edit (if using R2)
- Account: Analytics:Read (for Analytics Engine)

### 2. Set Environment Variables

```bash
export TF_VAR_cloudflare_api_token="your-api-token"
export TF_VAR_cloudflare_account_id="your-account-id"
```

Or create `terraform.tfvars` (gitignored):

```hcl
cloudflare_api_token  = "your-api-token"
cloudflare_account_id = "your-account-id"
```

## Usage

### Initialize

```bash
cd packages/infra/envs/dev
terraform init
```

### Plan

```bash
terraform plan
```

### Apply

```bash
terraform apply
```

## Environments

| Environment | Worker Suffix | Analytics Dataset |
|-------------|---------------|-------------------|
| dev | `-dev` | `devtool_metrics_dev` |
| staging | `-staging` | `devtool_metrics_staging` |
| prod | (none) | `devtool_metrics_prod` |

## Workers Deployed

| Worker | Purpose |
|--------|---------|
| devtool-app | Astro SSR app |
| devtool-rpc | JSON-RPC gateway |
| devtool-sync | Long-poll sync + DO |
| devtool-block | Block processor |
| devtool-contracts | Contract artifacts |
| devtool-metrics | Analytics ingestion |

## Secrets Management

**IMPORTANT**: Secrets are NOT managed by Terraform (to avoid storing in state).

Inject secrets via Wrangler after Terraform apply:

```bash
# Dev (local)
echo "your-secret" | wrangler secret put ALCHEMY_API_KEY --name devtool-rpc-dev

# Staging/Prod (CI)
echo "$ALCHEMY_API_KEY" | wrangler secret put ALCHEMY_API_KEY --name devtool-rpc-staging
```

### Required Secrets per Worker

| Worker | Secrets |
|--------|---------|
| devtool-rpc | `ALCHEMY_API_KEY` |
| devtool-sync | `ALCHEMY_API_KEY` |
| devtool-block | `ALCHEMY_API_KEY` |
| devtool-contracts | (none) |
| devtool-metrics | (none) |
| devtool-app | `AUTH_SECRET` |

## Durable Objects

The `devtool-block` worker contains the `BlockFeedDO` Durable Object class.

Due to known issues with Terraform DO migrations:
1. Terraform creates the worker shell
2. Wrangler deploys the actual code with migrations

See: https://github.com/cloudflare/terraform-provider-cloudflare/issues/5898

## Workers.dev URLs

After deployment, workers are accessible at:

```
https://devtool-app-dev.<subdomain>.workers.dev
https://devtool-rpc-dev.<subdomain>.workers.dev
...
```

The subdomain is configured in Cloudflare dashboard under Workers & Pages > Your subdomain.

## CI/CD Pipeline

```yaml
# Example GitHub Actions
- name: Terraform Init
  run: terraform init
  working-directory: packages/infra/envs/staging

- name: Terraform Apply
  run: terraform apply -auto-approve
  env:
    TF_VAR_cloudflare_api_token: ${{ secrets.CLOUDFLARE_API_TOKEN }}
    TF_VAR_cloudflare_account_id: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}

- name: Deploy Workers
  run: pnpm wrangler deploy
  # Wrangler deploys actual bundle over Terraform placeholder
  env:
    CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
    CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}

- name: Inject Secrets
  run: |
    echo "${{ secrets.ALCHEMY_API_KEY }}" | wrangler secret put ALCHEMY_API_KEY --name devtool-rpc-staging
  env:
    CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
    CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
```

## Remote State (Staging/Prod)

For staging/prod, configure remote backend (e.g., Cloudflare R2):

```hcl
backend "s3" {
  bucket   = "devtool-terraform-state"
  key      = "staging/terraform.tfstate"
  region   = "auto"
  endpoint = "https://<account_id>.r2.cloudflarestorage.com"

  skip_credentials_validation = true
  skip_metadata_api_check     = true
  skip_region_validation      = true
}
```
