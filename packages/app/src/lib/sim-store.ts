/**
 * Simulation artifact store.
 * Persists simulation inputs + results for permalinks.
 * Uses IndexedDB locally; R2-backed via API for shared links.
 */

import type {
	Address,
	Hex,
	BlockNumber,
	SimulationRequest,
	ExecutionResult,
	StateOverrides,
	Abi,
} from "@devtool/shared";

/** Unique simulation ID */
export type SimId = string & { readonly __brand: "SimId" };

/** Generate random sim ID */
export function generateSimId(): SimId {
	const bytes = crypto.getRandomValues(new Uint8Array(16));
	const hex = Array.from(bytes)
		.map((b) => b.toString(16).padStart(2, "0"))
		.join("");
	return hex as SimId;
}

/** Simulation input (user-provided) */
export type SimInput = {
	/** Target contract */
	to?: Address;
	/** Caller address */
	from?: Address;
	/** Raw calldata */
	data?: Hex;
	/** Value in wei */
	value?: bigint;
	/** Gas limit */
	gas?: bigint;
	/** Gas price (legacy) */
	gasPrice?: bigint;
	/** Block number override */
	blockNumber?: number;
	/** State overrides */
	stateOverrides?: StateOverrides;
	/** Timestamp override */
	timestampOverride?: number;
	/** Contract ABI (for decoding) */
	abi?: Abi;
	/** Selected function name */
	functionName?: string;
	/** Decoded args (for UI re-population) */
	args?: unknown[];
	/** Transaction hash to replay */
	txHash?: Hex;
};

/** Stored simulation artifact */
export type SimArtifact = {
	id: SimId;
	input: SimInput;
	result?: ExecutionResult;
	createdAt: number;
	/** Block number simulation ran against */
	blockNumber?: number;
	/** Error if simulation failed to run */
	error?: string;
};

const DB_NAME = "devtool-sim";
const DB_VERSION = 1;
const STORE_NAME = "simulations";

// Browser environment check
const isBrowser =
	typeof window !== "undefined" && typeof indexedDB !== "undefined";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
	if (!isBrowser) {
		return Promise.reject(new Error("IndexedDB not available in this environment"));
	}
	if (dbPromise) return dbPromise;

	dbPromise = new Promise((resolve, reject) => {
		const request = indexedDB.open(DB_NAME, DB_VERSION);

		request.onerror = () => reject(request.error);
		request.onsuccess = () => resolve(request.result);

		request.onupgradeneeded = (event) => {
			const db = (event.target as IDBOpenDBRequest).result;
			if (!db.objectStoreNames.contains(STORE_NAME)) {
				const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
				store.createIndex("createdAt", "createdAt");
			}
		};
	});

	return dbPromise;
}

/** Save simulation to IndexedDB */
export async function saveSim(artifact: SimArtifact): Promise<void> {
	const db = await openDB();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE_NAME, "readwrite");
		const store = tx.objectStore(STORE_NAME);

		// Serialize bigints for storage
		const serialized = serializeArtifact(artifact);
		store.put(serialized);

		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error);
		tx.onabort = () => reject(tx.error ?? new Error("Transaction aborted"));
	});
}

/** Load simulation from IndexedDB */
export async function loadSim(id: SimId): Promise<SimArtifact | null> {
	const db = await openDB();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE_NAME, "readonly");
		const store = tx.objectStore(STORE_NAME);
		const request = store.get(id);

		request.onerror = () => reject(request.error);
		request.onsuccess = () => {
			const result = request.result;
			if (!result) {
				resolve(null);
				return;
			}
			resolve(deserializeArtifact(result));
		};
	});
}

/** Delete simulation from IndexedDB */
export async function deleteSim(id: SimId): Promise<void> {
	const db = await openDB();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE_NAME, "readwrite");
		const store = tx.objectStore(STORE_NAME);
		store.delete(id);

		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error);
		tx.onabort = () => reject(tx.error ?? new Error("Transaction aborted"));
	});
}

/** List recent simulations */
export async function listRecentSims(limit = 10): Promise<SimArtifact[]> {
	const db = await openDB();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE_NAME, "readonly");
		const store = tx.objectStore(STORE_NAME);
		const index = store.index("createdAt");
		const request = index.openCursor(null, "prev");

		const results: SimArtifact[] = [];
		request.onerror = () => reject(request.error);
		request.onsuccess = () => {
			const cursor = request.result;
			if (cursor && results.length < limit) {
				results.push(deserializeArtifact(cursor.value));
				cursor.continue();
			} else {
				resolve(results);
			}
		};
	});
}

/** Clear old simulations (keep last N) */
export async function pruneOldSims(keepCount = 50): Promise<number> {
	const db = await openDB();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE_NAME, "readwrite");
		const store = tx.objectStore(STORE_NAME);
		const index = store.index("createdAt");
		const request = index.openCursor(null, "prev");

		let count = 0;
		let deleted = 0;

		request.onerror = () => reject(request.error);
		request.onsuccess = () => {
			const cursor = request.result;
			if (cursor) {
				count++;
				if (count > keepCount) {
					cursor.delete();
					deleted++;
				}
				cursor.continue();
			} else {
				resolve(deleted);
			}
		};
	});
}

// Serialization helpers for bigint
// Use unique marker to avoid collision with user data
const BIGINT_MARKER = "__devtool_bigint__";
type SerializedBigInt = { [BIGINT_MARKER]: string; __type: "bigint" };

// Legacy marker for backward compatibility (never deployed, but safe to support)
type LegacySerializedBigInt = { __bigint: string };

function isSerializedBigInt(val: unknown): val is SerializedBigInt {
	return (
		val !== null &&
		typeof val === "object" &&
		BIGINT_MARKER in val &&
		"__type" in val &&
		(val as SerializedBigInt).__type === "bigint" &&
		typeof (val as SerializedBigInt)[BIGINT_MARKER] === "string"
	);
}

function isLegacySerializedBigInt(val: unknown): val is LegacySerializedBigInt {
	return (
		val !== null &&
		typeof val === "object" &&
		"__bigint" in val &&
		Object.keys(val).length === 1 &&
		typeof (val as LegacySerializedBigInt).__bigint === "string"
	);
}

function serializeValue(val: unknown): unknown {
	if (typeof val === "bigint") {
		return { [BIGINT_MARKER]: val.toString(), __type: "bigint" } as SerializedBigInt;
	}
	if (Array.isArray(val)) {
		return val.map(serializeValue);
	}
	if (val && typeof val === "object") {
		const result: Record<string, unknown> = {};
		for (const [k, v] of Object.entries(val)) {
			result[k] = serializeValue(v);
		}
		return result;
	}
	return val;
}

function deserializeValue(val: unknown): unknown {
	if (isSerializedBigInt(val)) {
		return BigInt(val[BIGINT_MARKER]);
	}
	// Support legacy format for backward compatibility
	if (isLegacySerializedBigInt(val)) {
		return BigInt(val.__bigint);
	}
	if (Array.isArray(val)) {
		return val.map(deserializeValue);
	}
	if (val && typeof val === "object") {
		const result: Record<string, unknown> = {};
		for (const [k, v] of Object.entries(val)) {
			result[k] = deserializeValue(v);
		}
		return result;
	}
	return val;
}

function serializeArtifact(artifact: SimArtifact): unknown {
	return serializeValue(artifact);
}

function deserializeArtifact(data: unknown): SimArtifact {
	return deserializeValue(data) as SimArtifact;
}

/** Convert SimInput to SimulationRequest for Tevm */
export function toSimulationRequest(input: SimInput): SimulationRequest {
	return {
		to: input.to,
		from: input.from,
		data: input.data,
		value: input.value,
		gas: input.gas,
		gasPrice: input.gasPrice,
		blockNumber: input.blockNumber as BlockNumber | undefined,
		stateOverrides: input.stateOverrides,
		createTrace: true,
		createAccessList: true,
	};
}
