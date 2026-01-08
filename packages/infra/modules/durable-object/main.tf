# Durable Object Module
# Configures Durable Object class bindings for a worker
#
# Note: DOs are defined within worker scripts. This module provides
# the binding configuration to be passed to the worker module.
# Actual DO class must be exported from the worker script.
#
# Due to known Terraform provider issues with DO migrations,
# it's recommended to use Wrangler for DO deployment and only
# use Terraform for other infrastructure.

terraform {
  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
  }
}

# This module outputs binding configuration for use in worker modules
# No resources created here - DOs are part of worker scripts

locals {
  binding = {
    name       = var.binding_name
    type       = "durable_object_namespace"
    class_name = var.class_name
    # Only set script_name if binding to external script
    script_name = var.script_name
  }

  migration = {
    new_tag            = var.migration_tag
    new_classes        = var.enable_sqlite ? null : [var.class_name]
    new_sqlite_classes = var.enable_sqlite ? [var.class_name] : null
  }
}
