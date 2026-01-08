output "binding" {
  description = "Analytics Engine binding configuration for worker module"
  value       = local.binding
}

output "dataset_name" {
  description = "Analytics Engine dataset name"
  value       = var.dataset_name
}
