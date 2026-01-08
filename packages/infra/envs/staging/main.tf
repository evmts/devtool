# Staging Environment
# Base Explorer + Tevm Debugger Infrastructure
#
# Uses workers.dev subdomain (no custom domain needed)
# Secrets injected via CI: `wrangler secret put` - NOT in Terraform state

terraform {
  required_version = ">= 1.0"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
  }

  # Remote backend for staging - configure bucket before use
  # backend "s3" {
  #   bucket = "devtool-terraform-state"
  #   key    = "staging/terraform.tfstate"
  #   region = "auto"
  #   # Use Cloudflare R2 as S3-compatible backend
  #   endpoint = "https://<account_id>.r2.cloudflarestorage.com"
  # }

  backend "local" {
    path = "terraform.tfstate"
  }
}

provider "cloudflare" {
  api_token = var.cloudflare_api_token
}

# -----------------------------------------------------------------------------
# Durable Object Configuration (for BlockFeed)
# -----------------------------------------------------------------------------

module "block_feed_do" {
  source = "../../modules/durable-object"

  binding_name  = "BLOCK_FEED"
  class_name    = "BlockFeedDO"
  migration_tag = "v1"
  enable_sqlite = true
}

# -----------------------------------------------------------------------------
# Analytics Engine Configuration
# -----------------------------------------------------------------------------

module "analytics" {
  source = "../../modules/analytics"

  binding_name = "METRICS"
  dataset_name = "devtool_metrics_staging"
  env          = "staging"
}

# -----------------------------------------------------------------------------
# Workers
# -----------------------------------------------------------------------------

module "worker_app" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-app-staging"
  env                = "staging"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-app-staging placeholder') } }"
  main_module = "index.js"

  bindings = [
    {
      name    = "RPC"
      type    = "service"
      service = "devtool-rpc-staging"
    },
    {
      name    = "SYNC"
      type    = "service"
      service = "devtool-sync-staging"
    },
    {
      name    = "CONTRACTS"
      type    = "service"
      service = "devtool-contracts-staging"
    },
    module.analytics.binding
  ]
}

module "worker_rpc" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-rpc-staging"
  env                = "staging"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-rpc-staging placeholder') } }"
  main_module = "index.js"

  bindings = [
    module.analytics.binding
  ]
}

module "worker_sync" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-sync-staging"
  env                = "staging"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-sync-staging placeholder') } }"
  main_module = "index.js"

  bindings = [
    module.block_feed_do.binding,
    module.analytics.binding
  ]
}

module "worker_block" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-block-staging"
  env                = "staging"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-block-staging placeholder') } }"
  main_module = "index.js"

  migrations = module.block_feed_do.migration

  bindings = [
    module.block_feed_do.binding,
    module.analytics.binding
  ]
}

module "worker_contracts" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-contracts-staging"
  env                = "staging"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-contracts-staging placeholder') } }"
  main_module = "index.js"

  bindings = [
    module.analytics.binding
  ]
}

module "worker_metrics" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-metrics-staging"
  env                = "staging"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-metrics-staging placeholder') } }"
  main_module = "index.js"

  bindings = [
    module.analytics.binding
  ]
}

# -----------------------------------------------------------------------------
# Variables (same as dev)
# -----------------------------------------------------------------------------

variable "cloudflare_api_token" {
  description = "Cloudflare API token with Workers permissions"
  type        = string
  sensitive   = true
}

variable "cloudflare_account_id" {
  description = "Cloudflare account ID"
  type        = string
}

# -----------------------------------------------------------------------------
# Outputs
# -----------------------------------------------------------------------------

output "worker_app_name" {
  value = module.worker_app.worker_name
}

output "worker_rpc_name" {
  value = module.worker_rpc.worker_name
}

output "worker_sync_name" {
  value = module.worker_sync.worker_name
}

output "worker_block_name" {
  value = module.worker_block.worker_name
}

output "worker_contracts_name" {
  value = module.worker_contracts.worker_name
}

output "worker_metrics_name" {
  value = module.worker_metrics.worker_name
}

output "analytics_dataset" {
  value = module.analytics.dataset_name
}

output "environment" {
  value = "staging"
}
