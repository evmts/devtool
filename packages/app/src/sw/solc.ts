/**
 * Solc compilation + sourcemap bundling in Service Worker.
 * Caches compiled bundles in IndexedDB for offline reuse.
 */

import type { Address, ContractArtifact, SolcInput, SourceLocation } from '@devtool/shared';
import wrapper from 'solc/wrapper';
import type {
	SourceMapBundle,
	SourceMapRequest,
	SourceMapResponse,
	SourceMapStatus,
} from '../lib/source-map-types.js';

declare const self: ServiceWorkerGlobalScope & typeof globalThis;

type SolcCompiler = {
	readonly compile: (input: string) => string;
};

type SolcOutput = {
	readonly errors?: Array<{ readonly severity?: string; readonly formattedMessage?: string }>;
	readonly contracts?: Record<
		string,
		Record<
			string,
			{
				readonly evm?: {
					readonly deployedBytecode?: { readonly object?: string; readonly sourceMap?: string };
				};
			}
		>
	>;
	readonly sources?: Record<string, { readonly id?: number }>;
};

const SOLC_BASE_URL = 'https://binaries.soliditylang.org/bin';
const SOLC_CACHE = 'solc-bin-v1';
const DB_NAME = 'devtool-sourcemaps';
const DB_VERSION = 1;
const STORE_BUNDLES = 'bundles';

const compilerCache = new Map<string, SolcCompiler>();
let dbPromise: Promise<IDBDatabase> | null = null;

function normalizeCompilerVersion(version: string): string {
	if (version.startsWith('v')) return version;
	return `v${version}`;
}

async function openDB(): Promise<IDBDatabase> {
	if (dbPromise) return dbPromise;

	dbPromise = new Promise((resolve, reject) => {
		const request = indexedDB.open(DB_NAME, DB_VERSION);

		request.onerror = () => reject(request.error);
		request.onsuccess = () => resolve(request.result);

		request.onupgradeneeded = (event) => {
			const db = (event.target as IDBOpenDBRequest).result;
			if (!db.objectStoreNames.contains(STORE_BUNDLES)) {
				db.createObjectStore(STORE_BUNDLES, { keyPath: 'address' });
			}
		};
	});

	return dbPromise;
}

async function getCachedBundle(address: Address): Promise<SourceMapBundle | null> {
	const db = await openDB();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE_BUNDLES, 'readonly');
		const store = tx.objectStore(STORE_BUNDLES);
		const request = store.get(address.toLowerCase());

		request.onerror = () => reject(request.error);
		request.onsuccess = () => resolve(request.result ?? null);
	});
}

async function storeBundle(bundle: SourceMapBundle): Promise<void> {
	const db = await openDB();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE_BUNDLES, 'readwrite');
		const store = tx.objectStore(STORE_BUNDLES);

		store.put({ ...bundle, address: bundle.address.toLowerCase() });

		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error);
		tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'));
	});
}

async function getSolcScript(version: string): Promise<string> {
	const normalized = normalizeCompilerVersion(version);
	const url = `${SOLC_BASE_URL}/soljson-${normalized}.js`;

	const cache = await caches.open(SOLC_CACHE);
	const cached = await cache.match(url);
	if (cached) {
		return cached.text();
	}

	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`Failed to fetch solc ${normalized}`);
	}

	await cache.put(url, response.clone());
	return response.text();
}

async function loadSolc(version: string): Promise<SolcCompiler> {
	const normalized = normalizeCompilerVersion(version);
	const existing = compilerCache.get(normalized);
	if (existing) return existing;

	const script = await getSolcScript(normalized);
	const blobUrl = URL.createObjectURL(new Blob([script], { type: 'text/javascript' }));

	const previousModule = (self as { Module?: unknown }).Module;
	(self as { Module?: unknown }).Module = {};

	try {
		importScripts(blobUrl);
	} finally {
		URL.revokeObjectURL(blobUrl);
	}

	const soljson = (self as { Module?: unknown }).Module;
	(self as { Module?: unknown }).Module = previousModule;

	if (!soljson) {
		throw new Error(`Failed to load solc module for ${normalized}`);
	}

	const compiler = wrapper(soljson as Record<string, unknown>) as SolcCompiler;
	compilerCache.set(normalized, compiler);
	return compiler;
}

function buildStandardInput(artifact: ContractArtifact): SolcInput | null {
	if (artifact.solcInput) return artifact.solcInput;
	if (!artifact.sources) return null;

	const sources = Object.fromEntries(
		Object.entries(artifact.sources).map(([filename, content]) => [filename, { content }])
	);

	return {
		language: 'Solidity',
		sources,
		settings: {},
	};
}

function withOutputSelection(input: SolcInput): SolcInput {
	const settings = { ...(input.settings ?? {}) } as Record<string, unknown>;
	const outputSelection = settings.outputSelection;
	if (!outputSelection || typeof outputSelection !== 'object') {
		settings.outputSelection = {
			'*': {
				'*': ['evm.deployedBytecode.object', 'evm.deployedBytecode.sourceMap'],
			},
		};
	} else {
		const outputSelectionRecord = outputSelection as Record<string, Record<string, string[]>>;
		const allTargets = outputSelectionRecord['*'] ?? {};
		const existing = allTargets['*'] ?? [];
		const merged = Array.from(
			new Set([...existing, 'evm.deployedBytecode.object', 'evm.deployedBytecode.sourceMap'])
		);

		settings.outputSelection = {
			...outputSelectionRecord,
			'*': {
				...allTargets,
				'*': merged,
			},
		};
	}

	return {
		language: 'Solidity',
		sources: input.sources,
		settings,
	};
}

function hashBytecode(bytecode: string): `0x${string}` {
	const len = bytecode.length;
	if (len <= 68) return bytecode as `0x${string}`;

	const prefix = bytecode.slice(0, 66);
	const suffix = bytecode.slice(-64);
	return `0x${prefix.slice(2)}${suffix}${len.toString(16).padStart(8, '0')}` as `0x${string}`;
}

function buildSourceIndexMap(output: SolcOutput): string[] {
	const entries = output.sources ? Object.entries(output.sources) : [];
	if (entries.length === 0) return [];

	const maxId = Math.max(...entries.map(([, source]) => source.id ?? 0));
	const list = new Array<string>(maxId + 1).fill('');
	for (const [filename, source] of entries) {
		if (source.id !== undefined) {
			list[source.id] = filename;
		}
	}
	return list;
}

function buildLineOffsets(source: string): number[] {
	const offsets = [0];
	for (let i = 0; i < source.length; i++) {
		if (source[i] === '\n') {
			offsets.push(i + 1);
		}
	}
	return offsets;
}

function findLineAndColumn(offsets: number[], index: number): { line: number; column: number } {
	let low = 0;
	let high = offsets.length - 1;

	while (low <= high) {
		const mid = Math.floor((low + high) / 2);
		const start = offsets[mid];
		const next = mid + 1 < offsets.length ? offsets[mid + 1] : Number.MAX_SAFE_INTEGER;

		if (index >= start && index < next) {
			return { line: mid + 1, column: index - start };
		}
		if (index < start) {
			high = mid - 1;
		} else {
			low = mid + 1;
		}
	}

	return { line: 1, column: 0 };
}

function parseSourceMap(
	map: string
): Array<{ start: number; length: number; file: number; jump?: SourceLocation['jump'] }> {
	const entries = map.split(';');
	const result: Array<{
		start: number;
		length: number;
		file: number;
		jump?: SourceLocation['jump'];
	}> = [];

	let last = { start: 0, length: 0, file: -1, jump: undefined as SourceLocation['jump'] };

	for (const entry of entries) {
		if (!entry) {
			result.push({ ...last });
			continue;
		}

		const [startRaw, lengthRaw, fileRaw, jumpRaw] = entry.split(':');
		const start = startRaw === '' || startRaw === undefined ? last.start : Number(startRaw);
		const length = lengthRaw === '' || lengthRaw === undefined ? last.length : Number(lengthRaw);
		const file = fileRaw === '' || fileRaw === undefined ? last.file : Number(fileRaw);
		const jump = (
			jumpRaw === '' || jumpRaw === undefined ? last.jump : jumpRaw
		) as SourceLocation['jump'];

		last = { start, length, file, jump };
		result.push({ ...last });
	}

	return result;
}

function buildPcMap(
	bytecode: string,
	sourceMap: string,
	sources: Record<string, string>,
	sourceList: string[]
): Array<SourceLocation | null> {
	const normalized = bytecode.startsWith('0x') ? bytecode.slice(2) : bytecode;
	const byteLength = Math.floor(normalized.length / 2);
	const pcMap = new Array<SourceLocation | null>(byteLength).fill(null);

	const mapEntries = parseSourceMap(sourceMap);
	const lineOffsets = new Map<string, number[]>();

	const pcByInstruction: number[] = [];
	let pc = 0;
	while (pc < byteLength) {
		const op = Number.parseInt(normalized.slice(pc * 2, pc * 2 + 2), 16);
		pcByInstruction.push(pc);
		if (op >= 0x60 && op <= 0x7f) {
			const pushBytes = op - 0x5f;
			pc += 1 + pushBytes;
		} else {
			pc += 1;
		}
	}

	for (let i = 0; i < pcByInstruction.length; i++) {
		const entry = mapEntries[i];
		if (!entry) continue;
		if (entry.file < 0) continue;

		const filename = sourceList[entry.file] ?? '';
		if (!filename) continue;

		const source = sources[filename];
		if (!source) continue;

		let offsets = lineOffsets.get(filename);
		if (!offsets) {
			offsets = buildLineOffsets(source);
			lineOffsets.set(filename, offsets);
		}

		const { line, column } = findLineAndColumn(offsets, entry.start);

		pcMap[pcByInstruction[i]] = {
			file: filename,
			start: entry.start,
			length: entry.length,
			line,
			column,
			jump: entry.jump,
		};
	}

	return pcMap;
}

function pickContractOutput(
	output: SolcOutput,
	artifact: ContractArtifact
): { contractName: string; bytecode: string; sourceMap: string; sourceList: string[] } | null {
	if (!output.contracts) return null;

	const sourceList = buildSourceIndexMap(output);
	const fallbackSourceList =
		sourceList.length === 0 && artifact.sources ? Object.keys(artifact.sources) : sourceList;

	let selected: { file: string; contract: string } | null = null;
	const compilationTarget = (
		artifact.solcInput?.settings as { compilationTarget?: Record<string, string> } | undefined
	)?.compilationTarget;

	if (compilationTarget) {
		const [file, contract] = Object.entries(compilationTarget)[0] ?? [];
		if (file && contract) {
			selected = { file, contract };
		}
	}

	if (!selected && artifact.name) {
		for (const [file, contracts] of Object.entries(output.contracts)) {
			for (const contractName of Object.keys(contracts)) {
				if (contractName === artifact.name) {
					selected = { file, contract: contractName };
					break;
				}
			}
			if (selected) break;
		}
	}

	if (!selected) {
		const [file, contracts] = Object.entries(output.contracts)[0] ?? [];
		const contractName = contracts ? Object.keys(contracts)[0] : undefined;
		if (file && contractName) {
			selected = { file, contract: contractName };
		}
	}

	if (!selected) return null;

	const contractOutput = output.contracts[selected.file]?.[selected.contract];
	const bytecode = contractOutput?.evm?.deployedBytecode?.object;
	const sourceMap = contractOutput?.evm?.deployedBytecode?.sourceMap;

	if (!bytecode || !sourceMap) return null;

	return {
		contractName: selected.contract,
		bytecode,
		sourceMap,
		sourceList: fallbackSourceList,
	};
}

async function fetchContractArtifact(
	address: Address,
	chainId: number,
	authToken: string | null
): Promise<ContractArtifact | null> {
	const headers: HeadersInit = {};
	if (authToken) {
		headers['Authorization'] = `Bearer ${authToken}`;
	}

	const response = await fetch(`/contracts/${chainId}/${address.toLowerCase()}`, { headers });
	if (!response.ok) return null;
	return response.json() as Promise<ContractArtifact>;
}

function createBundle(
	artifact: ContractArtifact,
	status: SourceMapStatus,
	pcMap: Array<SourceLocation | null>
): SourceMapBundle {
	return {
		address: artifact.address,
		bytecodeHash: artifact.bytecodeHash,
		compilerVersion: artifact.compilerVersion,
		contractName: artifact.name,
		pcMap,
		status,
	};
}

async function compileArtifact(artifact: ContractArtifact): Promise<SourceMapBundle> {
	if (!artifact.verified || !artifact.sources || !artifact.compilerVersion) {
		return createBundle(artifact, 'missing', []);
	}

	const input = buildStandardInput(artifact);
	if (!input) {
		return createBundle(artifact, 'missing', []);
	}

	const compiler = await loadSolc(artifact.compilerVersion);
	const output = JSON.parse(
		compiler.compile(JSON.stringify(withOutputSelection(input)))
	) as SolcOutput;

	const fatalErrors = output.errors?.filter((err) => err.severity === 'error') ?? [];
	if (fatalErrors.length > 0) {
		return createBundle(artifact, 'error', []);
	}

	const picked = pickContractOutput(output, artifact);
	if (!picked) {
		return createBundle(artifact, 'error', []);
	}

	const compiledHash = hashBytecode(picked.bytecode);
	const status =
		artifact.bytecodeHash && compiledHash !== artifact.bytecodeHash ? 'mismatch' : 'ready';

	const sources = artifact.sources;
	const pcMap = buildPcMap(picked.bytecode, picked.sourceMap, sources, picked.sourceList);

	return {
		address: artifact.address,
		bytecodeHash: artifact.bytecodeHash,
		compilerVersion: artifact.compilerVersion,
		contractName: picked.contractName,
		pcMap,
		status,
	};
}

export async function ensureSourceMapBundles(
	request: SourceMapRequest,
	authToken: string | null
): Promise<SourceMapResponse> {
	const bundles: SourceMapBundle[] = [];
	const errors: string[] = [];

	for (const address of request.addresses) {
		const artifact = await fetchContractArtifact(address, request.chainId, authToken);
		if (!artifact) {
			bundles.push({
				address,
				pcMap: [],
				status: 'missing',
			});
			continue;
		}

		const cached = await getCachedBundle(address);
		if (
			cached &&
			cached.status === 'ready' &&
			cached.bytecodeHash === artifact.bytecodeHash &&
			cached.compilerVersion === artifact.compilerVersion
		) {
			bundles.push(cached);
			continue;
		}

		try {
			const bundle = await compileArtifact(artifact);
			await storeBundle(bundle);
			bundles.push(bundle);
		} catch (err) {
			errors.push(err instanceof Error ? err.message : String(err));
			bundles.push(createBundle(artifact, 'error', []));
		}
	}

	return {
		ok: errors.length === 0,
		bundles,
		errors: errors.length ? errors : undefined,
	};
}
