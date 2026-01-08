/**
 * Token auth using HMAC-SHA256.
 * Simpler than JWT for MVP - tokens are short-lived + silent refresh.
 * Works in both browser and Cloudflare Workers (Web Crypto API).
 */

/// <reference lib="dom" />

export interface TokenPayload {
  /** Subject (e.g., session ID) */
  sub: string
  /** Expiry timestamp (seconds) */
  exp: number
  /** Issued at timestamp (seconds) */
  iat: number
}

/** Default token TTL: 15 minutes */
export const DEFAULT_TOKEN_TTL = 15 * 60

/**
 * Convert string to Uint8Array (UTF-8)
 */
function stringToBytes(str: string): Uint8Array {
  return new TextEncoder().encode(str)
}

/**
 * Convert Uint8Array to hex string
 */
function bytesToHexString(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * Convert hex string to Uint8Array
 */
function hexStringToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = Number.parseInt(hex.slice(i, i + 2), 16)
  }
  return bytes
}

/**
 * Create HMAC key from secret string
 */
async function createHmacKey(secret: string): Promise<CryptoKey> {
  const keyData = stringToBytes(secret)
  return crypto.subtle.importKey(
    'raw',
    keyData.buffer as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  )
}

/**
 * Sign data with HMAC-SHA256
 */
async function hmacSign(key: CryptoKey, data: string): Promise<string> {
  const dataBytes = stringToBytes(data)
  const signature = await crypto.subtle.sign('HMAC', key, dataBytes.buffer as ArrayBuffer)
  return bytesToHexString(new Uint8Array(signature))
}

/**
 * Verify HMAC-SHA256 signature
 */
async function hmacVerify(key: CryptoKey, data: string, signature: string): Promise<boolean> {
  const sigBytes = hexStringToBytes(signature)
  const dataBytes = stringToBytes(data)
  return crypto.subtle.verify('HMAC', key, sigBytes.buffer as ArrayBuffer, dataBytes.buffer as ArrayBuffer)
}

/**
 * Base64url encode (no padding, URL-safe)
 */
function base64UrlEncode(str: string): string {
  // Use btoa for browser/CF Workers, handle unicode
  const base64 = btoa(
    encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, p1) =>
      String.fromCharCode(Number.parseInt(p1, 16))
    )
  )
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/**
 * Base64url decode
 */
function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/')
  const padding = base64.length % 4
  if (padding) base64 += '='.repeat(4 - padding)
  const decoded = atob(base64)
  return decodeURIComponent(
    decoded
      .split('')
      .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`)
      .join('')
  )
}

/**
 * Mint a signed token.
 * Token format: {base64url(payload)}.{hex(signature)}
 */
export async function mintToken(
  secret: string,
  payload: Omit<TokenPayload, 'iat'>
): Promise<string> {
  const fullPayload: TokenPayload = {
    ...payload,
    iat: Math.floor(Date.now() / 1000),
  }
  const payloadStr = JSON.stringify(fullPayload)
  const encodedPayload = base64UrlEncode(payloadStr)
  const key = await createHmacKey(secret)
  const signature = await hmacSign(key, encodedPayload)
  return `${encodedPayload}.${signature}`
}

/**
 * Verify token signature and return payload.
 * Returns null if invalid signature or malformed.
 * Does NOT check expiry - use isTokenExpired separately.
 */
export async function verifyToken(secret: string, token: string): Promise<TokenPayload | null> {
  const parts = token.split('.')
  if (parts.length !== 2) return null

  const [encodedPayload, signature] = parts
  if (!encodedPayload || !signature) return null

  try {
    const key = await createHmacKey(secret)
    const valid = await hmacVerify(key, encodedPayload, signature)
    if (!valid) return null

    const payloadStr = base64UrlDecode(encodedPayload)
    const payload = JSON.parse(payloadStr) as TokenPayload

    // Validate payload shape
    if (
      typeof payload.sub !== 'string' ||
      typeof payload.exp !== 'number' ||
      typeof payload.iat !== 'number'
    ) {
      return null
    }

    return payload
  } catch {
    return null
  }
}

/**
 * Check if token payload is expired.
 */
export function isTokenExpired(payload: TokenPayload): boolean {
  const now = Math.floor(Date.now() / 1000)
  return payload.exp <= now
}

/**
 * Verify and check expiry in one call.
 * Returns payload if valid and not expired, null otherwise.
 */
export async function verifyAndCheckToken(
  secret: string,
  token: string
): Promise<TokenPayload | null> {
  const payload = await verifyToken(secret, token)
  if (!payload) return null
  if (isTokenExpired(payload)) return null
  return payload
}
