/// <reference types="astro/client" />

// Cloudflare runtime environment
interface CloudflareRuntime {
  env?: {
    AUTH_SECRET?: string
    ALCHEMY_API_KEY?: string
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
  readonly ALCHEMY_API_KEY?: string
  readonly DEV: boolean
  readonly PROD: boolean
  readonly MODE: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
