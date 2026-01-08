# Analytics Engine Module
# Configures Analytics Engine dataset bindings for workers
#
# Note: Analytics Engine datasets are created automatically when first written to.
# This module provides binding configuration for workers to write metrics.

terraform {
  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
  }
}

# Analytics Engine datasets are created implicitly when written to
# This module outputs the binding configuration for use in worker modules

locals {
  binding = {
    name    = var.binding_name
    type    = "analytics_engine"
    dataset = var.dataset_name
  }
}
