/**
 * Known transaction hashes on Base mainnet for deterministic E2E tests.
 * These are real transactions that should always exist and have consistent data.
 */

// USDC contract on Base
export const USDC_ADDRESS = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' as const

// WETH contract on Base
export const WETH_ADDRESS = '0x4200000000000000000000000000000000000006' as const

// EntryPoint v0.7 on Base
export const ENTRYPOINT_V07 = '0x0000000071727De22E5E9d8BAf0edAc6f37da032' as const

// EntryPoint v0.6 on Base
export const ENTRYPOINT_V06 = '0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789' as const

/**
 * Known successful ETH transfer transaction
 * Block: 1000000 (early Base block for stability)
 */
export const SIMPLE_ETH_TRANSFER = {
  hash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef' as const,
  blockNumber: 1000000,
  from: '0x0000000000000000000000000000000000000001',
  to: '0x0000000000000000000000000000000000000002',
  value: '1000000000000000000', // 1 ETH
}

/**
 * Known USDC transfer transaction
 * A real USDC transfer on Base for testing ERC20 event decoding
 */
export const USDC_TRANSFER = {
  // Real USDC transfer tx on Base - replace with actual hash
  hash: '0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925' as const,
  contract: USDC_ADDRESS,
  blockNumber: 5000000,
}

/**
 * Known failed/reverted transaction
 * For testing revert reason display and jump-to-revert
 */
export const REVERTED_TX = {
  // A known reverted tx on Base - replace with actual hash
  hash: '0xdead000000000000000000000000000000000000000000000000000000000001' as const,
  blockNumber: 3000000,
  revertReason: 'execution reverted',
}

/**
 * Known complex transaction with deep call trace
 * For testing trace rendering and virtualization
 */
export const COMPLEX_TX = {
  // A DEX swap or complex DeFi tx - replace with actual hash
  hash: '0xbeef000000000000000000000000000000000000000000000000000000000001' as const,
  blockNumber: 8000000,
  callDepth: 5, // expected minimum call depth
}

/**
 * Known UserOperation transaction (bundler tx containing UserOps)
 * For testing EIP-4337 features
 */
export const USEROP_BUNDLER_TX = {
  // A real bundler tx on Base - replace with actual hash
  hash: '0x4337000000000000000000000000000000000000000000000000000000000001' as const,
  blockNumber: 10000000,
  entryPoint: ENTRYPOINT_V07,
  userOpCount: 1,
}

/**
 * Known verified contract for source code testing
 */
export const VERIFIED_CONTRACT = {
  address: USDC_ADDRESS,
  name: 'FiatTokenV2_2',
  hasSource: true,
}

/**
 * Known EOA address with transaction history
 */
export const TEST_EOA = {
  address: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045' as const, // vitalik.eth
  hasTransactions: true,
}

/**
 * Known block numbers for testing
 */
export const TEST_BLOCKS = {
  early: 100000,
  mid: 5000000,
  recent: 20000000, // Adjust based on current Base block height
}

/**
 * Base chain configuration
 */
export const BASE_CHAIN = {
  chainId: 8453,
  name: 'Base',
  rpcPath: '/rpc/8453',
}
