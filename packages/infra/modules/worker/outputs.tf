output "worker_name" {
  description = "Deployed worker script name"
  value       = cloudflare_workers_script.worker.script_name
}

output "worker_id" {
  description = "Worker script ID"
  value       = cloudflare_workers_script.worker.id
}

# Workers.dev URL format: <script_name>.<account_subdomain>.workers.dev
# Note: account_subdomain must be configured separately in Cloudflare dashboard
output "workers_dev_url" {
  description = "Workers.dev URL (requires workers.dev subdomain enabled)"
  value       = "https://${var.name}.${var.account_id}.workers.dev"
}
