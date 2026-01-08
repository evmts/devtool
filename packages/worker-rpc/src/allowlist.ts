/**
 * RPC method allowlist/denylist for JSON-RPC gateway.
 * Reuses canonical lists from @devtool/shared.
 */

import { RPC_ALLOWLIST, RPC_DENYLIST, JSON_RPC_ERROR_CODES } from '@devtool/shared'

/** Check if method is in allowlist */
export function isAllowedMethod(method: string): boolean {
  return (RPC_ALLOWLIST as readonly string[]).includes(method)
}

/** Check if method is explicitly denied (mempool/send methods) */
export function isDeniedMethod(method: string): boolean {
  // Check exact matches
  if ((RPC_DENYLIST as readonly string[]).includes(method)) return true
  // Check prefix matches (e.g., 'wallet_' matches 'wallet_connect')
  for (const denied of RPC_DENYLIST) {
    if (denied.endsWith('_') && method.startsWith(denied)) return true
  }
  return false
}

export type MethodValidation =
  | { allowed: true }
  | { allowed: false; code: number; message: string }

/** Validate method and return error details if not allowed */
export function validateMethod(method: string): MethodValidation {
  if (isDeniedMethod(method)) {
    return {
      allowed: false,
      code: JSON_RPC_ERROR_CODES.METHOD_NOT_ALLOWED,
      message: `Method ${method} is not allowed`,
    }
  }
  if (!isAllowedMethod(method)) {
    return {
      allowed: false,
      code: JSON_RPC_ERROR_CODES.METHOD_NOT_FOUND,
      message: `Method ${method} is not supported`,
    }
  }
  return { allowed: true }
}

export { RPC_ALLOWLIST, RPC_DENYLIST }
