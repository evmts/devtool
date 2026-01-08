import { decodeEventLog, decodeFunctionData } from "tevm";
import type {
	Abi,
	Address,
	CallTrace,
	DecodedValue,
	EventLog,
	ExecutionResult,
	StateChanges,
	TraceStep,
} from "@devtool/shared";
import type { ContractArtifact } from "@devtool/shared";
import type { TraceCall } from "../components/TraceTree";
import type { TxEvent } from "../components/tx/TxEvents";
import type { AccountStateChange, StorageChange } from "../components/tx/TxStateChanges";

type ArtifactMap = Map<Address, ContractArtifact>;

function formatDecodedValue(value: unknown): string {
	if (typeof value === "bigint") return value.toString();
	if (typeof value === "string") return value;
	if (typeof value === "number" || typeof value === "boolean") {
		return String(value);
	}
	if (Array.isArray(value)) {
		return `[${value.map(formatDecodedValue).join(", ")}]`;
	}
	if (value && typeof value === "object") {
		return JSON.stringify(value, (_key, val) => {
			if (typeof val === "bigint") return val.toString();
			return val;
		});
	}
	return String(value);
}

function decodeFunctionCall(abi: Abi, data: string): {
	functionName: string;
	args: DecodedValue[];
} | null {
	try {
		const decoded = decodeFunctionData({ abi, data: data as `0x${string}` });
		const args = decoded.args ?? [];
		const func = abi.find(
			(item) =>
				item.type === "function" &&
				item.name === decoded.functionName &&
				item.inputs?.length === args.length
		);
		if (!func || func.type !== "function") {
			return {
				functionName: decoded.functionName,
				args: args.map((arg) => ({
					type: "unknown",
					value: arg,
				})),
			};
		}

		const decodedArgs = func.inputs.map((input, index) => ({
			name: input.name || `arg${index}`,
			type: input.type,
			value: args[index],
		}));

		return {
			functionName: decoded.functionName,
			args: decodedArgs,
		};
	} catch {
		return null;
	}
}

function decodeEvent(
	abi: Abi,
	log: EventLog
): { name: string; signature: string; params: TxEvent["decodedParams"] } | null {
	try {
		// Cast topics to the expected tuple type
		const topics = log.topics as [] | [`0x${string}`, ...`0x${string}`[]];
		const decoded = decodeEventLog({
			abi,
			topics,
			data: log.data,
			strict: false,
		});

		const event = abi.find(
			(item) => item.type === "event" && item.name === decoded.eventName
		);

		const eventName = decoded.eventName ?? "Unknown";
		if (!event || event.type !== "event") {
			return {
				name: eventName,
				signature: eventName,
				params: [],
			};
		}

		const decodedArgs = decoded.args as Record<string | number, unknown> | undefined;
		const params = event.inputs.map((input, index) => {
			const argValue = decodedArgs
				? (decodedArgs[input.name || ""] ?? decodedArgs[index] ?? null)
				: null;
			return {
				name: input.name || `arg${index}`,
				type: input.type,
				value: formatDecodedValue(argValue),
				indexed: input.indexed ?? false,
			};
		});

		const signature = `${event.name}(${event.inputs.map((i) => i.type).join(",")})`;
		return { name: event.name, signature, params };
	} catch {
		return null;
	}
}

function callFunctionLabel(call: CallTrace, artifact?: ContractArtifact): string {
	if (artifact?.abi) {
		const decoded = decodeFunctionCall(artifact.abi, call.input);
		if (decoded) return decoded.functionName;
	}
	if (call.input && call.input.length >= 10) {
		return call.input.slice(0, 10);
	}
	return call.type;
}

function mapCallTrace(call: CallTrace, artifacts: ArtifactMap): TraceCall {
	const artifact = call.to ? artifacts.get(call.to) : undefined;
	const functionLabel = callFunctionLabel(call, artifact);
	const children = call.children.map((child) => mapCallTrace(child, artifacts));

	// Map CALLCODE to CALL for UI display (rarely used)
	const displayType = call.type === 'CALLCODE' ? 'CALL' : call.type;

	return {
		type: displayType as TraceCall["type"],
		from: call.from,
		to: call.to ?? call.createdAddress ?? "",
		function: functionLabel,
		input: call.input,
		output: call.output,
		value: call.value ? call.value.toString() : undefined,
		gasUsed: call.gasUsed ? Number(call.gasUsed) : undefined,
		gasProvided: call.gas ? Number(call.gas) : undefined,
		error: call.error,
		revertReason: call.revertReason,
		children,
		depth: call.depth,
	};
}

export function mapExecutionTrace(
	callTrace: CallTrace,
	artifacts: ArtifactMap
): TraceCall[] {
	return [mapCallTrace(callTrace, artifacts)];
}

export function mapExecutionEvents(
	logs: readonly EventLog[],
	artifacts: ArtifactMap
): TxEvent[] {
	return logs.map((log) => {
		const artifact = artifacts.get(log.address);
		const decoded = artifact?.abi ? decodeEvent(artifact.abi, log) : null;
		return {
			name: decoded?.name,
			signature: decoded?.signature,
			contractAddress: log.address,
			contractName: artifact?.name,
			topics: [...log.topics],
			data: log.data,
			logIndex: log.logIndex,
			decodedParams: decoded?.params,
		};
	});
}

export function mapExecutionStateChanges(
	stateChanges: StateChanges,
	artifacts: ArtifactMap
): AccountStateChange[] {
	const accounts = new Map<Address, AccountStateChange>();

	function getAccount(address: Address): AccountStateChange {
		const existing = accounts.get(address);
		if (existing) return existing;
		const artifact = artifacts.get(address);
		const entry: AccountStateChange = {
			address,
			name: artifact?.name,
			isContract: !!artifact?.bytecodeHash || !!artifact?.verified,
			storage: [],
		};
		accounts.set(address, entry);
		return entry;
	}

	for (const change of stateChanges.balances) {
		const entry = getAccount(change.address);
		entry.balanceBefore = change.oldBalance.toString();
		entry.balanceAfter = change.newBalance.toString();
	}

	for (const change of stateChanges.nonces) {
		const entry = getAccount(change.address);
		entry.nonceBefore = Number(change.oldNonce);
		entry.nonceAfter = Number(change.newNonce);
	}

	for (const change of stateChanges.code) {
		const entry = getAccount(change.address);
		entry.codeChanged = change.oldCode !== change.newCode;
		entry.isContract = true;
	}

	for (const change of stateChanges.storage) {
		const entry = getAccount(change.address);
		entry.isContract = true;
		const storage: StorageChange = {
			slot: change.slot,
			oldValue: change.oldValue,
			newValue: change.newValue,
		};
		entry.storage = entry.storage ? [...entry.storage, storage] : [storage];
	}

	return Array.from(accounts.values());
}

export function mapExecutionContracts(
	callTrace: CallTrace,
	logs: readonly EventLog[],
	artifacts: ArtifactMap
): { address: string; name?: string }[] {
	const addresses = new Set<Address>();

	function walk(call: CallTrace) {
		if (call.to) addresses.add(call.to);
		if (call.createdAddress) addresses.add(call.createdAddress);
		for (const child of call.children) walk(child);
	}

	walk(callTrace);

	for (const log of logs) {
		addresses.add(log.address);
	}

	return Array.from(addresses).map((address) => ({
		address,
		name: artifacts.get(address)?.name,
	}));
}

export function decodeInputForOverview(
	abi: Abi | undefined,
	input: string
): { methodName?: string; decodedInput?: { name: string; type: string; value: string }[] } {
	if (!abi) return {};
	const decoded = decodeFunctionCall(abi, input);
	if (!decoded) return {};
	return {
		methodName: decoded.functionName,
		decodedInput: decoded.args.map((arg) => ({
			name: arg.name ?? "",
			type: arg.type,
			value: formatDecodedValue(arg.value),
		})),
	};
}

export function methodIdFromInput(input: string): string | undefined {
	if (!input || input.length < 10) return undefined;
	return input.slice(0, 10);
}

export function stepsFromExecution(
	execution: ExecutionResult
): TraceStep[] | undefined {
	return execution.stepTrace ? [...execution.stepTrace] : undefined;
}
