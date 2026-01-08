/// <reference types="astro/client" />

// Cloudflare runtime environment
interface CloudflareRuntime {
  env?: {
    AUTH_SECRET?: string
    JSON_RPC_URL?: string
    [key: string]: string | undefined
  }
}

declare namespace App {
  interface Locals {
    runtime?: CloudflareRuntime
  }
}

interface ImportMetaEnv {
  readonly AUTH_SECRET?: string
  readonly JSON_RPC_URL?: string
  readonly DEV: boolean
  readonly PROD: boolean
  readonly MODE: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
