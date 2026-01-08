# Production Environment
# Base Explorer + Tevm Debugger Infrastructure
#
# Uses workers.dev subdomain (custom domain can be added later)
# Secrets injected via CI: `wrangler secret put` - NOT in Terraform state
#
# IMPORTANT: Review all changes carefully before applying to prod

terraform {
  required_version = ">= 1.0"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
  }

  # Remote backend for prod - configure bucket before use
  # backend "s3" {
  #   bucket = "devtool-terraform-state"
  #   key    = "prod/terraform.tfstate"
  #   region = "auto"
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
  dataset_name = "devtool_metrics_prod"
  env          = "prod"
}

# -----------------------------------------------------------------------------
# Workers (Production naming - no suffix)
# -----------------------------------------------------------------------------

module "worker_app" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-app"
  env                = "prod"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-app placeholder') } }"
  main_module = "index.js"

  bindings = [
    {
      name    = "RPC"
      type    = "service"
      service = "devtool-rpc"
    },
    {
      name    = "SYNC"
      type    = "service"
      service = "devtool-sync"
    },
    {
      name    = "CONTRACTS"
      type    = "service"
      service = "devtool-contracts"
    },
    module.analytics.binding
  ]
}

module "worker_rpc" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-rpc"
  env                = "prod"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-rpc placeholder') } }"
  main_module = "index.js"

  bindings = [
    module.analytics.binding
  ]
}

module "worker_sync" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-sync"
  env                = "prod"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-sync placeholder') } }"
  main_module = "index.js"

  bindings = [
    module.block_feed_do.binding,
    module.analytics.binding
  ]
}

module "worker_block" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-block"
  env                = "prod"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-block placeholder') } }"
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
  name               = "devtool-contracts"
  env                = "prod"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-contracts placeholder') } }"
  main_module = "index.js"

  bindings = [
    module.analytics.binding
  ]
}

module "worker_metrics" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-metrics"
  env                = "prod"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-metrics placeholder') } }"
  main_module = "index.js"

  bindings = [
    module.analytics.binding
  ]
}

# -----------------------------------------------------------------------------
# Variables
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
  value = "prod"
}
