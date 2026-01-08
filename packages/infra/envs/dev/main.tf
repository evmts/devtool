# Development Environment
# Base Explorer + Tevm Debugger Infrastructure
#
# Uses workers.dev subdomain for development (no custom domain needed)
# Secrets injected via `wrangler secret put` - NOT in Terraform state

terraform {
  required_version = ">= 1.0"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
  }

  # Local state for dev - use remote backend for staging/prod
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
  dataset_name = "devtool_metrics_dev"
  env          = "dev"
}

# -----------------------------------------------------------------------------
# Workers
# -----------------------------------------------------------------------------

# App Worker - Astro SSR
module "worker_app" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-app-dev"
  env                = "dev"
  compatibility_date = "2024-01-01"

  # Placeholder content - actual bundle deployed via Wrangler
  content     = "export default { fetch() { return new Response('devtool-app-dev placeholder') } }"
  main_module = "index.js"

  bindings = [
    # Service bindings to other workers
    {
      name    = "RPC"
      type    = "service"
      service = "devtool-rpc-dev"
    },
    {
      name    = "SYNC"
      type    = "service"
      service = "devtool-sync-dev"
    },
    {
      name    = "CONTRACTS"
      type    = "service"
      service = "devtool-contracts-dev"
    },
    module.analytics.binding
  ]
}

# RPC Worker - JSON-RPC Gateway
module "worker_rpc" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-rpc-dev"
  env                = "dev"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-rpc-dev placeholder') } }"
  main_module = "index.js"

  bindings = [
    module.analytics.binding
  ]
}

# Sync Worker - Long-poll sync + DO
module "worker_sync" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-sync-dev"
  env                = "dev"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-sync-dev placeholder') } }"
  main_module = "index.js"

  bindings = [
    module.block_feed_do.binding,
    module.analytics.binding
  ]
}

# Block Worker - Block processor with Durable Object
module "worker_block" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-block-dev"
  env                = "dev"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-block-dev placeholder') } }"
  main_module = "index.js"

  # BlockFeedDO is defined in this worker
  migrations = module.block_feed_do.migration

  bindings = [
    module.block_feed_do.binding,
    module.analytics.binding
  ]
}

# Contracts Worker - Contract artifacts via whatsabi
module "worker_contracts" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-contracts-dev"
  env                = "dev"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-contracts-dev placeholder') } }"
  main_module = "index.js"

  bindings = [
    module.analytics.binding
  ]
}

# Metrics Worker - Analytics ingestion
module "worker_metrics" {
  source = "../../modules/worker"

  account_id         = var.cloudflare_account_id
  name               = "devtool-metrics-dev"
  env                = "dev"
  compatibility_date = "2024-01-01"

  content     = "export default { fetch() { return new Response('devtool-metrics-dev placeholder') } }"
  main_module = "index.js"

  bindings = [
    module.analytics.binding
  ]
}
