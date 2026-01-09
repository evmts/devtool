/**
 * Contract ABI fetch API route
 * GET /contracts/:chainId/:address
 *
 * Fetches verified ABI from Basescan for Base chain contracts.
 * Returns ContractArtifact with ABI if verified, minimal artifact if not.
 */

import type { Abi, Address, ContractArtifact, SolcInput, Timestamp } from '@devtool/shared';
import { asChainId, isAddress, verifyAndCheckToken } from '@devtool/shared';
import type { APIRoute } from 'astro';

/** Basescan API response */
type BasescanResponse = {
	status: '0' | '1';
	message: string;
	result: Array<{
		SourceCode: string;
		ABI: string;
		ContractName: string;
		CompilerVersion: string;
		OptimizationUsed: string;
		Runs: string;
		EVMVersion: string;
	}>;
};

/** Sourcify API base URL - free, no API key needed */
const SOURCIFY_API = 'https://sourcify.dev/server';

/** Etherscan v2 API base URL - works for all chains with single API key */
const ETHERSCAN_V2_API = 'https://api.etherscan.io/v2/api';

/** Supported chains with RPC URLs */
const CHAIN_CONFIG: Record<number, { rpcUrl: string }> = {
	8453: {
		rpcUrl: 'https://mainnet.base.org',
	},
	84532: {
		rpcUrl: 'https://sepolia.base.org',
	},
};

/** Get auth token from request */
function getAuthToken(request: Request): string | null {
	const authHeader = request.headers.get('Authorization');
	if (authHeader?.startsWith('Bearer ')) {
		return authHeader.slice(7);
	}
	const cookie = request.headers.get('Cookie');
	if (cookie) {
		const match = cookie.match(/devtool_token=([^;]+)/);
		if (match?.[1]) return match[1];
	}
	return null;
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
		});
		if (!res.ok) return null;
		const data = (await res.json()) as { result?: string };
		if (!data.result || data.result === '0x' || data.result === '0x0') return null;
		return data.result;
	} catch {
		return null;
	}
}

/** Sourcify metadata response */
type SourcifyFile = {
	name: string;
	path: string;
	content: string;
};

/** Fetch verified source from Sourcify (free, no API key) */
async function fetchFromSourcify(
	address: string,
	chainId: number
): Promise<{
	abi?: Abi;
	name?: string;
	sources?: Record<string, string>;
	compilerVersion?: string;
	solcInput?: SolcInput;
	verified: boolean;
}> {
	// Sourcify uses lowercase addresses
	const lowerAddress = address.toLowerCase();

	try {
		// First check if contract is verified on Sourcify
		const checkRes = await fetch(
			`${SOURCIFY_API}/check-all-by-addresses?addresses=${lowerAddress}&chainIds=${chainId}`
		);
		if (!checkRes.ok) return { verified: false };

		const checkData = (await checkRes.json()) as Array<{
			address: string;
			chainIds: Array<{ chainId: string | number; status: string }>;
		}>;
		// Compare chainId as strings to handle both string and number responses
		const match = checkData[0]?.chainIds?.find((c) => String(c.chainId) === String(chainId));
		if (!match || (match.status !== 'perfect' && match.status !== 'partial')) {
			return { verified: false };
		}

		// Fetch the files to get metadata.json with ABI
		const filesRes = await fetch(`${SOURCIFY_API}/files/${chainId}/${lowerAddress}`);
		if (!filesRes.ok) return { verified: false };

		const files = (await filesRes.json()) as SourcifyFile[];
		const metadataFile = files.find((f) => f.name === 'metadata.json');
		if (!metadataFile) return { verified: false };

		const metadata = JSON.parse(metadataFile.content) as {
			language?: string;
			compiler?: { version?: string };
			output?: { abi?: Abi };
			settings?: { compilationTarget?: Record<string, string> } & Record<string, unknown>;
			sources?: Record<string, unknown>;
		};

		const abi = metadata.output?.abi;
		if (!abi) return { verified: false };

		// Extract contract name from compilation target
		const compilationTarget = metadata.settings?.compilationTarget;
		const name = compilationTarget ? Object.values(compilationTarget)[0] : undefined;

		const sources: Record<string, string> = {};
		for (const file of files) {
			if (file.name === 'metadata.json') continue;
			sources[file.path] = file.content;
		}

		const solcInput: SolcInput | undefined =
			metadata.language === 'Solidity'
				? {
						language: 'Solidity',
						sources: Object.fromEntries(
							Object.entries(sources).map(([path, content]) => [path, { content }])
						),
						settings: metadata.settings,
					}
				: undefined;

		return {
			abi,
			name,
			sources: Object.keys(sources).length > 0 ? sources : undefined,
			compilerVersion: metadata.compiler?.version,
			solcInput,
			verified: true,
		};
	} catch {
		return { verified: false };
	}
}

/** Fetch verified source from Etherscan v2 API (requires API key) */
async function fetchFromEtherscan(
	address: string,
	chainId: number,
	apiKey: string
): Promise<{
	abi?: Abi;
	name?: string;
	sources?: Record<string, string>;
	compilerVersion?: string;
	solcInput?: SolcInput;
	verified: boolean;
}> {
	const params = new URLSearchParams({
		chainid: chainId.toString(),
		module: 'contract',
		action: 'getsourcecode',
		address: address.toLowerCase(),
		apikey: apiKey,
	});

	try {
		const res = await fetch(`${ETHERSCAN_V2_API}?${params}`);
		if (!res.ok) return { verified: false };

		const data = (await res.json()) as BasescanResponse;
		if (data.status !== '1' || !data.result?.[0]) return { verified: false };

		const result = data.result[0];
		if (!result.ABI || result.ABI === 'Contract source code not verified') {
			return { verified: false };
		}

		let abi: Abi | undefined;
		try {
			abi = JSON.parse(result.ABI) as Abi;
		} catch {
			return { verified: false };
		}

		const sources: Record<string, string> = {};
		let solcInput: SolcInput | undefined;

		if (result.SourceCode) {
			if (result.SourceCode.startsWith('{{')) {
				try {
					const sourceJson = JSON.parse(result.SourceCode.slice(1, -1)) as {
						language?: string;
						sources?: Record<string, { content: string }>;
						settings?: Record<string, unknown>;
					};
					if (sourceJson.sources) {
						for (const [filename, source] of Object.entries(sourceJson.sources)) {
							sources[filename] = source.content;
						}
					}
					if (sourceJson.language === 'Solidity' && sourceJson.sources) {
						solcInput = {
							language: 'Solidity',
							sources: sourceJson.sources,
							settings: sourceJson.settings,
						};
					}
				} catch {
					sources[`${result.ContractName}.sol`] = result.SourceCode;
				}
			} else if (result.SourceCode.startsWith('{')) {
				try {
					const sourceJson = JSON.parse(result.SourceCode) as {
						language?: string;
						sources?: Record<string, { content: string }>;
						settings?: Record<string, unknown>;
					};
					if (sourceJson.sources) {
						for (const [filename, source] of Object.entries(sourceJson.sources)) {
							sources[filename] = source.content;
						}
					}
					if (sourceJson.language === 'Solidity' && sourceJson.sources) {
						solcInput = {
							language: 'Solidity',
							sources: sourceJson.sources,
							settings: sourceJson.settings,
						};
					}
				} catch {
					sources[`${result.ContractName}.sol`] = result.SourceCode;
				}
			} else {
				sources[`${result.ContractName}.sol`] = result.SourceCode;
			}
		}

		if (!solcInput && Object.keys(sources).length > 0) {
			const optimizationEnabled = result.OptimizationUsed === '1';
			const runs = Number(result.Runs);
			const evmVersion = result.EVMVersion || undefined;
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
			};
		}

		return {
			abi,
			name: result.ContractName || undefined,
			sources: Object.keys(sources).length > 0 ? sources : undefined,
			compilerVersion: result.CompilerVersion || undefined,
			solcInput,
			verified: true,
		};
	} catch {
		return { verified: false };
	}
}

/** Simple bytecode hash for caching purposes */
function hashBytecode(bytecode: string): `0x${string}` {
	const len = bytecode.length;
	if (len <= 68) return bytecode as `0x${string}`;

	const prefix = bytecode.slice(0, 66);
	const suffix = bytecode.slice(-64);
	return `0x${prefix.slice(2)}${suffix}${len.toString(16).padStart(8, '0')}` as `0x${string}`;
}

export const GET: APIRoute = async ({ params, request, locals }) => {
	const { chainId: chainIdStr, address: addressStr } = params;

	// Validate chain ID
	const chainId = Number(chainIdStr);
	const chainConfig = CHAIN_CONFIG[chainId];
	if (!chainConfig) {
		return new Response(JSON.stringify({ error: 'Unsupported chain' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	// Validate address
	if (!addressStr || !isAddress(addressStr)) {
		return new Response(JSON.stringify({ error: 'Invalid address' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}
	const address = addressStr.toLowerCase() as Address;

	// Get runtime env from locals (Cloudflare adapter provides this)
	const runtime = (locals as { runtime?: { env?: Record<string, string> } }).runtime;
	const authSecret = runtime?.env?.AUTH_SECRET || import.meta.env.AUTH_SECRET;

	// Auth check - required in prod, optional in dev
	if (authSecret && !import.meta.env.DEV) {
		const token = getAuthToken(request);
		if (!token) {
			return new Response(JSON.stringify({ error: 'Authorization required' }), {
				status: 401,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		try {
			const payload = await verifyAndCheckToken(authSecret, token);
			if (!payload) {
				return new Response(JSON.stringify({ error: 'Invalid token' }), {
					status: 401,
					headers: { 'Content-Type': 'application/json' },
				});
			}
		} catch {
			return new Response(JSON.stringify({ error: 'Token verification failed' }), {
				status: 401,
				headers: { 'Content-Type': 'application/json' },
			});
		}
	}

	const now = Math.floor(Date.now() / 1000) as Timestamp;

	// Use chain-specific RPC URL, with env override for custom RPC
	const rpcUrl = runtime?.env?.JSON_RPC_URL || import.meta.env.JSON_RPC_URL || chainConfig.rpcUrl;

	// Check if address has bytecode
	const bytecode = await fetchBytecode(address, rpcUrl);
	if (!bytecode) {
		const artifact: ContractArtifact = {
			address,
			chainId: asChainId(chainId),
			verified: false,
			fetchedAt: now,
		};
		return new Response(JSON.stringify(artifact), {
			status: 200,
			headers: {
				'Content-Type': 'application/json',
				'Cache-Control': 'public, max-age=3600',
			},
		});
	}

	// Try Sourcify first (free, no API key needed)
	let verified = await fetchFromSourcify(address, chainId);

	// Fall back to Etherscan v2 if Sourcify didn't find it and we have an API key
	if (!verified.verified) {
		const etherscanApiKey = runtime?.env?.ETHERSCAN_API_KEY || import.meta.env.ETHERSCAN_API_KEY;
		if (etherscanApiKey) {
			verified = await fetchFromEtherscan(address, chainId, etherscanApiKey);
		}
	}

	const artifact: ContractArtifact = {
		address,
		chainId: asChainId(chainId),
		verified: verified.verified,
		abi: verified.abi,
		name: verified.name,
		sources: verified.sources,
		compilerVersion: verified.compilerVersion,
		solcInput: verified.solcInput,
		bytecodeHash: hashBytecode(bytecode),
		fetchedAt: now,
	};

	return new Response(JSON.stringify(artifact), {
		status: 200,
		headers: {
			'Content-Type': 'application/json',
			'Cache-Control': verified.verified ? 'public, max-age=604800' : 'public, max-age=3600',
		},
	});
};
