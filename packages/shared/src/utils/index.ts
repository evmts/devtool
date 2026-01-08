/**
 * Utility functions for caching, auth, and data operations.
 */

// Cache key generation
export {
  createCacheKey,
  hashParams,
  parseCacheKey,
  type CacheKeyOptions,
} from './cache-keys.js'

// Token auth (HMAC)
export {
  mintToken,
  verifyToken,
  verifyAndCheckToken,
  isTokenExpired,
  DEFAULT_TOKEN_TTL,
  type TokenPayload,
} from './auth.js'

// Hex utilities
export {
  hexToBytes,
  bytesToHex,
  padHex,
  concatHex,
  sliceHex,
  hexLength,
  isZeroHex,
  hexEquals,
  numberToHex,
  hexToNumber,
  hexToBigInt,
} from './hex.js'

// Address utilities
export {
  isValidAddress,
  checksumAddress,
  normalizeAddress,
  hasValidChecksum,
  addressEquals,
  padAddress,
} from './address.js'

// IndexSupply query builders
export {
  buildBlocksQuery,
  buildTxsQuery,
  buildLogsQuery,
  buildUserOpQuery,
  buildTxByHashQuery,
  buildBlockByNumberQuery,
  buildIndexSupplyRequest,
  type BlocksQueryParams,
  type TxsCursor,
  type TxsQueryParams,
  type LogsQueryParams,
  type UserOpQueryParams,
  type TxByHashQueryParams,
  type BlockByNumberQueryParams,
  type IndexSupplyRequest,
} from './indexsupply.js'
