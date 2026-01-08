variable "binding_name" {
  description = "Name for the Analytics Engine binding in worker code (e.g., METRICS)"
  type        = string
  default     = "METRICS"
}

variable "dataset_name" {
  description = "Analytics Engine dataset name"
  type        = string
}

variable "env" {
  description = "Environment name (dev, staging, prod)"
  type        = string
  default     = "dev"
}
