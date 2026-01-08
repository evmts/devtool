output "worker_name" {
  description = "Deployed worker script name"
  value       = cloudflare_workers_script.worker.script_name
}

output "worker_id" {
  description = "Worker script ID"
  value       = cloudflare_workers_script.worker.id
}

# Note: workers.dev URL format is <script_name>.<subdomain>.workers.dev
# The subdomain is configured in Cloudflare dashboard, not derivable from account_id.
# Use Cloudflare dashboard or wrangler to get the actual URL after deployment.
