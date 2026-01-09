/**
 * Contract ABI fetch API route
 * GET /contracts/:chainId/:address
 *
 * Fetches verified ABI from Basescan for Base chain contracts.
 * Returns ContractArtifact with ABI if verified, minimal artifact if not.
 */

import type { APIRoute } from 'astro'
import type { Abi, Address, ContractArtifact, Timestamp } from '@devtool/shared'
import { isAddress, verifyAndCheckToken, asChainId } from '@devtool/shared'

/** Basescan API response */
type BasescanResponse = {
  status: '0' | '1'
  message: string
  result: Array<{
    SourceCode: string
    ABI: string
    ContractName: string
    CompilerVersion: string
  }>
}

/** Sourcify API base URL - free, no API key needed */
const SOURCIFY_API = 'https://sourcify.dev/server'

/** Etherscan v2 API base URL - works for all chains with single API key */
const ETHERSCAN_V2_API = 'https://api.etherscan.io/v2/api'

/** Supported chains with RPC URLs */
const CHAIN_CONFIG: Record<number, { rpcUrl: string }> = {
  8453: {
    rpcUrl: 'https://mainnet.base.org',
  },
  84532: {
    rpcUrl: 'https://sepolia.base.org',
  },
}

/** Get auth token from request */
function getAuthToken(request: Request): string | null {
  const authHeader = request.headers.get('Authorization')
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7)
  }
  const cookie = request.headers.get('Cookie')
  if (cookie) {
    const match = cookie.match(/devtool_token=([^;]+)/)
    if (match?.[1]) return match[1]
  }
  return null
}

/** Fetch bytecode to verify contract exists */
async function fetchBytecode(address: string, rpcUrl: string): Promise<string | null> {
  try {
    const res = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_getCode',
        params: [address, 'latest'],
      }),
    })
    if (!res.ok) return null
    const data = await res.json() as { result?: string }
    if (!data.result || data.result === '0x' || data.result === '0x0') return null
    return data.result
  } catch {
    return null
  }
}

/** Sourcify metadata response */
type SourcifyFile = {
  name: string
  path: string
  content: string
}

/** Fetch verified source from Sourcify (free, no API key) */
async function fetchFromSourcify(
  address: string,
  chainId: number
): Promise<{ abi?: Abi; name?: string; verified: boolean }> {
  // Sourcify uses lowercase addresses
  const lowerAddress = address.toLowerCase()

  try {
    // First check if contract is verified on Sourcify
    const checkRes = await fetch(
      `${SOURCIFY_API}/check-all-by-addresses?addresses=${lowerAddress}&chainIds=${chainId}`
    )
    if (!checkRes.ok) return { verified: false }

    const checkData = await checkRes.json() as Array<{ address: string; chainIds: Array<{ chainId: string | number; status: string }> }>
    // Compare chainId as strings to handle both string and number responses
    const match = checkData[0]?.chainIds?.find(c => String(c.chainId) === String(chainId))
    if (!match || (match.status !== 'perfect' && match.status !== 'partial')) {
      return { verified: false }
    }

    // Fetch the files to get metadata.json with ABI
    const filesRes = await fetch(`${SOURCIFY_API}/files/${chainId}/${lowerAddress}`)
    if (!filesRes.ok) return { verified: false }

    const files = await filesRes.json() as SourcifyFile[]
    const metadataFile = files.find(f => f.name === 'metadata.json')
    if (!metadataFile) return { verified: false }

    const metadata = JSON.parse(metadataFile.content) as {
      output?: { abi?: Abi }
      settings?: { compilationTarget?: Record<string, string> }
    }

    const abi = metadata.output?.abi
    if (!abi) return { verified: false }

    // Extract contract name from compilation target
    const compilationTarget = metadata.settings?.compilationTarget
    const name = compilationTarget ? Object.values(compilationTarget)[0] : undefined

    return { abi, name, verified: true }
  } catch {
    return { verified: false }
  }
}

/** Fetch verified source from Etherscan v2 API (requires API key) */
async function fetchFromEtherscan(
  address: string,
  chainId: number,
  apiKey: string
): Promise<{ abi?: Abi; name?: string; verified: boolean }> {
  const params = new URLSearchParams({
    chainid: chainId.toString(),
    module: 'contract',
    action: 'getsourcecode',
    address: address.toLowerCase(),
    apikey: apiKey,
  })

  try {
    const res = await fetch(`${ETHERSCAN_V2_API}?${params}`)
    if (!res.ok) return { verified: false }

    const data = await res.json() as BasescanResponse
    if (data.status !== '1' || !data.result?.[0]) return { verified: false }

    const result = data.result[0]
    if (!result.ABI || result.ABI === 'Contract source code not verified') {
      return { verified: false }
    }

    let abi: Abi | undefined
    try {
      abi = JSON.parse(result.ABI) as Abi
    } catch {
      return { verified: false }
    }

    return {
      abi,
      name: result.ContractName || undefined,
      verified: true,
    }
  } catch {
    return { verified: false }
  }
}

export const GET: APIRoute = async ({ params, request, locals }) => {
  const { chainId: chainIdStr, address: addressStr } = params

  // Validate chain ID
  const chainId = Number(chainIdStr)
  const chainConfig = CHAIN_CONFIG[chainId]
  if (!chainConfig) {
    return new Response(JSON.stringify({ error: 'Unsupported chain' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // Validate address
  if (!addressStr || !isAddress(addressStr)) {
    return new Response(JSON.stringify({ error: 'Invalid address' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }
  const address = addressStr.toLowerCase() as Address

  // Get runtime env from locals (Cloudflare adapter provides this)
  const runtime = (locals as { runtime?: { env?: Record<string, string> } }).runtime
  const authSecret = runtime?.env?.AUTH_SECRET || import.meta.env.AUTH_SECRET

  // Auth check - required in prod, optional in dev
  if (authSecret && !import.meta.env.DEV) {
    const token = getAuthToken(request)
    if (!token) {
      return new Response(JSON.stringify({ error: 'Authorization required' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    try {
      const payload = await verifyAndCheckToken(authSecret, token)
      if (!payload) {
        return new Response(JSON.stringify({ error: 'Invalid token' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        })
      }
    } catch {
      return new Response(JSON.stringify({ error: 'Token verification failed' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }
  }

  const now = Math.floor(Date.now() / 1000) as Timestamp

  // Use chain-specific RPC URL, with env override for custom RPC
  const rpcUrl = runtime?.env?.JSON_RPC_URL || import.meta.env.JSON_RPC_URL || chainConfig.rpcUrl

  // Check if address has bytecode
  const bytecode = await fetchBytecode(address, rpcUrl)
  if (!bytecode) {
    const artifact: ContractArtifact = {
      address,
      chainId: asChainId(chainId),
      verified: false,
      fetchedAt: now,
    }
    return new Response(JSON.stringify(artifact), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=3600',
      },
    })
  }

  // Try Sourcify first (free, no API key needed)
  let verified = await fetchFromSourcify(address, chainId)

  // Fall back to Etherscan v2 if Sourcify didn't find it and we have an API key
  if (!verified.verified) {
    const etherscanApiKey = runtime?.env?.ETHERSCAN_API_KEY || import.meta.env.ETHERSCAN_API_KEY
    if (etherscanApiKey) {
      verified = await fetchFromEtherscan(address, chainId, etherscanApiKey)
    }
  }

  const artifact: ContractArtifact = {
    address,
    chainId: asChainId(chainId),
    verified: verified.verified,
    abi: verified.abi,
    name: verified.name,
    fetchedAt: now,
  }

  return new Response(JSON.stringify(artifact), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': verified.verified ? 'public, max-age=604800' : 'public, max-age=3600',
    },
  })
}
