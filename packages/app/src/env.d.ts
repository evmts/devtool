/// <reference types="astro/client" />

// Cloudflare runtime environment
interface CloudflareRuntime {
  env?: {
    AUTH_SECRET?: string
    JSON_RPC_URL?: string
    INDEX_SUPPLY_API_KEY?: string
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
  readonly INDEX_SUPPLY_API_KEY?: string
  readonly DEV: boolean
  readonly PROD: boolean
  readonly MODE: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module 'solc/wrapper' {
  const wrapper: (soljson: Record<string, unknown>) => { compile: (input: string) => string }
  export default wrapper
}
