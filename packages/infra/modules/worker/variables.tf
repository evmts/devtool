variable "account_id" {
  description = "Cloudflare account ID"
  type        = string
}

variable "name" {
  description = "Worker script name"
  type        = string
}

variable "content" {
  description = "Worker script content (JS/TS bundle)"
  type        = string
  default     = "export default { fetch() { return new Response('placeholder') } }"
}

variable "main_module" {
  description = "Main module entry point filename"
  type        = string
  default     = "index.js"
}

variable "compatibility_date" {
  description = "Workers compatibility date"
  type        = string
  default     = "2024-01-01"
}

variable "compatibility_flags" {
  description = "Workers compatibility flags"
  type        = list(string)
  default     = []
}

variable "bindings" {
  description = "List of worker bindings"
  type = list(object({
    name         = string
    type         = string
    namespace_id = optional(string)
    bucket_name  = optional(string)
    class_name   = optional(string)
    script_name  = optional(string)
    service      = optional(string)
    environment  = optional(string)
    dataset      = optional(string)
    text         = optional(string)
    json         = optional(string)
  }))
  default = []
}

variable "migrations" {
  description = "Durable Object migrations configuration"
  type = object({
    new_tag            = optional(string)
    old_tag            = optional(string)
    new_classes        = optional(list(string))
    deleted_classes    = optional(list(string))
    renamed_classes    = optional(list(object({ from = string, to = string })))
    new_sqlite_classes = optional(list(string))
  })
  default = null
}

variable "env" {
  description = "Environment name (dev, staging, prod)"
  type        = string
  default     = "dev"
}
