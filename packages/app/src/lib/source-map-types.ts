import type { Address, Hex, SourceLocation } from '@devtool/shared';

export type SourceMapStatus = 'ready' | 'mismatch' | 'missing' | 'error';

export type SourceMapBundle = {
	readonly address: Address;
	readonly bytecodeHash?: Hex;
	readonly compilerVersion?: string;
	readonly contractName?: string;
	readonly pcMap: ReadonlyArray<SourceLocation | null>;
	readonly status: SourceMapStatus;
};

export type SourceMapRequest = {
	readonly chainId: number;
	readonly addresses: Address[];
};

export type SourceMapResponse = {
	readonly ok: boolean;
	readonly bundles: SourceMapBundle[];
	readonly errors?: string[];
};
