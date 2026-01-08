# Worker Module
# Deploys a Cloudflare Worker script with optional bindings
#
# Note: Actual script content should be deployed via Wrangler after
# Terraform creates the worker. This module creates the worker shell
# and configures bindings.

terraform {
  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
  }
}

resource "cloudflare_workers_script" "worker" {
  account_id  = var.account_id
  script_name = var.name
  content     = var.content
  main_module = var.main_module

  # Compatibility settings
  compatibility_date  = var.compatibility_date
  compatibility_flags = var.compatibility_flags

  # Bindings (list of objects)
  bindings = var.bindings

  # Durable Object migrations (single object, not list)
  migrations = var.migrations
}
