variable "binding_name" {
  description = "Name for the DO binding in worker code (e.g., BLOCK_FEED)"
  type        = string
}

variable "class_name" {
  description = "DO class name as exported from worker script (e.g., BlockFeedDO)"
  type        = string
}

variable "script_name" {
  description = "Script name if binding to DO in different worker (null for same script)"
  type        = string
  default     = null
}

variable "migration_tag" {
  description = "Migration tag version (e.g., v1, v2)"
  type        = string
  default     = "v1"
}

variable "enable_sqlite" {
  description = "Enable SQLite storage for this DO class"
  type        = bool
  default     = true
}
