# Worker URLs (workers.dev subdomain)
# Format: <script_name>.<subdomain>.workers.dev
# Note: subdomain is configured in Cloudflare dashboard, not account_id

output "worker_app_name" {
  description = "App worker script name"
  value       = module.worker_app.worker_name
}

output "worker_rpc_name" {
  description = "RPC worker script name"
  value       = module.worker_rpc.worker_name
}

output "worker_sync_name" {
  description = "Sync worker script name"
  value       = module.worker_sync.worker_name
}

output "worker_block_name" {
  description = "Block worker script name"
  value       = module.worker_block.worker_name
}

output "worker_contracts_name" {
  description = "Contracts worker script name"
  value       = module.worker_contracts.worker_name
}

output "worker_metrics_name" {
  description = "Metrics worker script name"
  value       = module.worker_metrics.worker_name
}

output "analytics_dataset" {
  description = "Analytics Engine dataset name"
  value       = module.analytics.dataset_name
}

output "environment" {
  description = "Current environment"
  value       = "dev"
}
