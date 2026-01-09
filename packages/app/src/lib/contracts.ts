import type { Address, ContractArtifact } from "@devtool/shared";
import { getValidToken } from "./auth";

const BASE_CHAIN_ID = 8453;
const artifactCache = new Map<string, ContractArtifact | null>();

export async function fetchContractArtifact(
	address: Address,
	chainId: number = BASE_CHAIN_ID
): Promise<ContractArtifact | null> {
	const cacheKey = `${chainId}:${address.toLowerCase()}`;
	if (artifactCache.has(cacheKey)) {
		return artifactCache.get(cacheKey) ?? null;
	}

	try {
		const token = await getValidToken();
		const res = await fetch(`/contracts/${chainId}/${address.toLowerCase()}`, {
			headers: token ? { Authorization: `Bearer ${token}` } : undefined,
		});

		if (!res.ok) {
			artifactCache.set(cacheKey, null);
			return null;
		}

		const artifact = (await res.json()) as ContractArtifact;
		artifactCache.set(cacheKey, artifact);
		return artifact;
	} catch {
		artifactCache.set(cacheKey, null);
		return null;
	}
}

export async function fetchContractArtifacts(
	addresses: Address[],
	chainId: number = BASE_CHAIN_ID
): Promise<Map<Address, ContractArtifact>> {
	const result = new Map<Address, ContractArtifact>();
	const unique = Array.from(new Set(addresses.map((addr) => addr.toLowerCase() as Address)));
	const artifacts = await Promise.all(
		unique.map((address) => fetchContractArtifact(address, chainId))
	);

	unique.forEach((address, index) => {
		const artifact = artifacts[index];
		if (artifact) {
			result.set(address, artifact);
		}
	});

	return result;
}
