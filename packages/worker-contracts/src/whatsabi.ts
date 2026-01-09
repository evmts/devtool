/**
 * whatsabi integration for fetching verified ABI/source.
 * Falls back to guessed ABI for unverified contracts.
 */

import type { Abi, Address, ChainId, ContractArtifact, SolcInput, Timestamp } from '@devtool/shared'

/** whatsabi autoload result shape (subset we use) */
type WhatsAbiResult = {
  abi: readonly unknown[]
  address: string
  // Optional metadata from verified sources
  name?: string
  compilerVersion?: string
  sources?: Record<string, string>
  sourcemaps?: Record<string, string>
}

/** Config for RPC provider */
export type WhatsAbiConfig = {
  /** RPC endpoint URL */
  rpcUrl: string
  /** Basescan API key (Base only for MVP) */
  basescanApiKey?: string
}

/**
 * Etherscan-like API response for verified source
 */
type EtherscanSourceResponse = {
  status: '0' | '1'
  message: string
  result: Array<{
    SourceCode: string
    ABI: string
    ContractName: string
    CompilerVersion: string
    OptimizationUsed: string
    Runs: string
    ConstructorArguments: string
    EVMVersion: string
    Library: string
    LicenseType: string
    Proxy: string
    Implementation: string
    SwarmSource: string
  }>
}

/** Supported chain IDs (Base only for MVP) */
const SUPPORTED_CHAINS = new Set([8453, 84532])

/**
 * Get Basescan API URL for chain (Base only for MVP)
 */
function getExplorerApiUrl(chainId: ChainId): string | null {
  switch (chainId) {
    case 8453:
      return 'https://api.basescan.org/api'
    case 84532: // Base Sepolia
      return 'https://api-sepolia.basescan.org/api'
    default:
      return null // Unsupported chain
  }
}

/**
 * Fetch verified source code from Basescan/Etherscan
 */
async function fetchVerifiedSource(
  address: Address,
  chainId: ChainId,
  apiKey?: string
): Promise<{
  abi?: Abi
  name?: string
  compilerVersion?: string
  sources?: Record<string, string>
  solcInput?: SolcInput
  verified: boolean
} | null> {
  const apiUrl = getExplorerApiUrl(chainId)
  if (!apiUrl) return null // Unsupported chain
  const params = new URLSearchParams({
    module: 'contract',
    action: 'getsourcecode',
    address: address.toLowerCase(),
    ...(apiKey && { apikey: apiKey }),
  })

  try {
    const response = await fetch(`${apiUrl}?${params}`)
    if (!response.ok) return null

    const data = (await response.json()) as EtherscanSourceResponse
    if (data.status !== '1' || !data.result?.[0]) return null

    const result = data.result[0]

    // Check if contract is verified (ABI exists and not "Contract source code not verified")
    if (!result.ABI || result.ABI === 'Contract source code not verified') {
      return { verified: false }
    }

    // Parse ABI
    let abi: Abi | undefined
    try {
      abi = JSON.parse(result.ABI) as Abi
    } catch {
      return { verified: false }
    }

    // Parse source code - could be JSON (multiple files) or plain text (single file)
    const sources: Record<string, string> = {}
    let solcInput: SolcInput | undefined
    if (result.SourceCode) {
      // Handle multi-file format (wrapped in {{}})
      if (result.SourceCode.startsWith('{{')) {
        try {
          // Remove outer braces and parse
          const sourceJson = JSON.parse(result.SourceCode.slice(1, -1)) as {
            language?: string
            sources?: Record<string, { content: string }>
            settings?: Record<string, unknown>
          }
          if (sourceJson.sources) {
            for (const [filename, source] of Object.entries(sourceJson.sources)) {
              sources[filename] = source.content
            }
          }
          if (sourceJson.language === 'Solidity' && sourceJson.sources) {
            solcInput = {
              language: 'Solidity',
              sources: sourceJson.sources,
              settings: sourceJson.settings,
            }
          }
        } catch {
          // Fallback: treat as single file
          sources[`${result.ContractName}.sol`] = result.SourceCode
        }
      } else if (result.SourceCode.startsWith('{')) {
        // Standard JSON input format
        try {
          const sourceJson = JSON.parse(result.SourceCode) as {
            language?: string
            sources?: Record<string, { content: string }>
            settings?: Record<string, unknown>
          }
          if (sourceJson.sources) {
            for (const [filename, source] of Object.entries(sourceJson.sources)) {
              sources[filename] = source.content
            }
          }
          if (sourceJson.language === 'Solidity' && sourceJson.sources) {
            solcInput = {
              language: 'Solidity',
              sources: sourceJson.sources,
              settings: sourceJson.settings,
            }
          }
        } catch {
          sources[`${result.ContractName}.sol`] = result.SourceCode
        }
      } else {
        // Plain text source
        sources[`${result.ContractName}.sol`] = result.SourceCode
      }
    }

    if (!solcInput && Object.keys(sources).length > 0) {
      const optimizationEnabled = result.OptimizationUsed === '1'
      const runs = Number(result.Runs)
      const evmVersion = result.EVMVersion || undefined
      solcInput = {
        language: 'Solidity',
        sources: Object.fromEntries(
          Object.entries(sources).map(([filename, content]) => [filename, { content }])
        ),
        settings: {
          optimizer: {
            enabled: optimizationEnabled,
            runs: Number.isFinite(runs) ? runs : undefined,
          },
          evmVersion: evmVersion || undefined,
        },
      }
    }

    return {
      abi,
      name: result.ContractName || undefined,
      compilerVersion: result.CompilerVersion || undefined,
      sources: Object.keys(sources).length > 0 ? sources : undefined,
      solcInput,
      verified: true,
    }
  } catch {
    return null
  }
}

/**
 * Fetch bytecode from RPC to check if address has code
 */
async function fetchBytecode(address: Address, rpcUrl: string): Promise<string | null> {
  try {
    const response = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_getCode',
        params: [address.toLowerCase(), 'latest'],
      }),
    })

    if (!response.ok) return null

    const data = (await response.json()) as { result?: string; error?: unknown }
    if (data.error || !data.result) return null

    // '0x' means no code (EOA)
    if (data.result === '0x' || data.result === '0x0') return null

    return data.result
  } catch {
    return null
  }
}

/**
 * Simple bytecode hash for caching purposes
 */
function hashBytecode(bytecode: string): `0x${string}` {
  // Simple hash: take first 32 bytes + last 32 bytes + length
  const len = bytecode.length
  if (len <= 68) return bytecode as `0x${string}`

  const prefix = bytecode.slice(0, 66) // 0x + 64 chars
  const suffix = bytecode.slice(-64)
  return `0x${prefix.slice(2)}${suffix}${len.toString(16).padStart(8, '0')}` as `0x${string}`
}

/**
 * Fetch contract artifact using Basescan API.
 * Returns verified source if available, otherwise marks as unverified.
 */
export async function fetchContractArtifact(
  address: Address,
  chainId: ChainId,
  config: WhatsAbiConfig
): Promise<ContractArtifact> {
  const now = Math.floor(Date.now() / 1000) as Timestamp

  // First check if address has bytecode
  const bytecode = await fetchBytecode(address, config.rpcUrl)

  if (!bytecode) {
    // EOA or non-existent address
    return {
      address,
      chainId,
      verified: false,
      fetchedAt: now,
    }
  }

  // Try to fetch verified source from Basescan (Base only for MVP)
  if (!SUPPORTED_CHAINS.has(chainId)) {
    return {
      address,
      chainId,
      verified: false,
      fetchedAt: now,
      bytecodeHash: hashBytecode(bytecode),
    }
  }

  const verified = await fetchVerifiedSource(address, chainId, config.basescanApiKey)

  if (verified?.verified && verified.abi) {
    return {
      address,
      chainId,
      abi: verified.abi,
      sources: verified.sources,
      solcInput: verified.solcInput,
      verified: true,
      fetchedAt: now,
      name: verified.name,
      compilerVersion: verified.compilerVersion,
      bytecodeHash: hashBytecode(bytecode),
    }
  }

  // Unverified contract - return minimal artifact
  return {
    address,
    chainId,
    verified: false,
    fetchedAt: now,
    bytecodeHash: hashBytecode(bytecode),
  }
}
