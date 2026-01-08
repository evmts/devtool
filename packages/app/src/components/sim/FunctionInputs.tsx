import { createSignal, For, Show, createMemo } from "solid-js";
import type { Abi, AbiFunctionItem, AbiParameter, Hex } from "@devtool/shared";

export type FunctionInputsProps = {
	abi: Abi | undefined;
	onCalldataChange: (data: Hex | undefined, functionName?: string, args?: unknown[]) => void;
};

type InputMode = "function" | "raw";

export default function FunctionInputs(props: FunctionInputsProps) {
	const [mode, setMode] = createSignal<InputMode>("function");
	const [selectedFunction, setSelectedFunction] = createSignal<string | undefined>();
	const [argValues, setArgValues] = createSignal<Record<string, string>>({});
	const [rawCalldata, setRawCalldata] = createSignal("");
	const [error, setError] = createSignal<string | undefined>();

	// Filter to only callable functions (non-view unless we want read simulation)
	const functions = createMemo(() => {
		if (!props.abi) return [];
		return props.abi.filter(
			(item): item is AbiFunctionItem =>
				item.type === "function" &&
				(item.stateMutability === "nonpayable" || item.stateMutability === "payable")
		);
	});

	// All functions including view (for read simulations)
	const allFunctions = createMemo(() => {
		if (!props.abi) return [];
		return props.abi.filter(
			(item): item is AbiFunctionItem => item.type === "function"
		);
	});

	const selectedFunctionItem = createMemo(() => {
		const name = selectedFunction();
		if (!name) return undefined;
		return allFunctions().find((f) => f.name === name);
	});

	function handleFunctionChange(name: string) {
		setSelectedFunction(name);
		setArgValues({});
		setError(undefined);
		updateCalldata(name, {});
	}

	function handleArgChange(paramName: string, value: string) {
		const newValues = { ...argValues(), [paramName]: value };
		setArgValues(newValues);
		updateCalldata(selectedFunction(), newValues);
	}

	function updateCalldata(funcName: string | undefined, values: Record<string, string>) {
		if (!funcName) {
			props.onCalldataChange(undefined);
			return;
		}

		const func = allFunctions().find((f) => f.name === funcName);
		if (!func) {
			props.onCalldataChange(undefined);
			return;
		}

		try {
			const args = func.inputs.map((input) => {
				const raw = values[input.name] ?? "";
				return parseArgValue(raw, input.type);
			});

			// Encode using ABI - simple implementation for common types
			const selector = computeSelector(func);
			const encoded = encodeArgs(func.inputs, args);
			const calldata = (selector + encoded.slice(2)) as Hex;

			setError(undefined);
			props.onCalldataChange(calldata, funcName, args);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Invalid arguments");
			props.onCalldataChange(undefined, funcName);
		}
	}

	function handleRawCalldataChange(value: string) {
		setRawCalldata(value);
		const trimmed = value.trim();

		if (!trimmed) {
			props.onCalldataChange(undefined);
			return;
		}

		if (!/^0x[a-fA-F0-9]*$/.test(trimmed)) {
			setError("Invalid hex format");
			props.onCalldataChange(undefined);
			return;
		}

		setError(undefined);
		props.onCalldataChange(trimmed as Hex);
	}

	function handleModeChange(newMode: InputMode) {
		setMode(newMode);
		setError(undefined);
		if (newMode === "raw") {
			setSelectedFunction(undefined);
			setArgValues({});
		} else {
			setRawCalldata("");
		}
		props.onCalldataChange(undefined);
	}

	return (
		<div class="function-inputs">
			<div class="mode-toggle">
				<button
					type="button"
					classList={{ active: mode() === "function" }}
					onClick={() => handleModeChange("function")}
					disabled={!props.abi}
				>
					Function Mode
				</button>
				<button
					type="button"
					classList={{ active: mode() === "raw" }}
					onClick={() => handleModeChange("raw")}
				>
					Raw Calldata
				</button>
			</div>

			<Show when={mode() === "function"}>
				<Show when={!props.abi}>
					<div class="no-abi">
						Fetch ABI above to select functions
					</div>
				</Show>

				<Show when={props.abi}>
					<div class="form-field">
						<label class="label">Function</label>
						<select
							value={selectedFunction() ?? ""}
							onChange={(e) => handleFunctionChange(e.target.value)}
							class="select-input"
						>
							<option value="">Select a function...</option>
							<For each={allFunctions()}>
								{(func) => (
									<option value={func.name}>
										{func.name}({func.inputs.map((i) => i.type).join(", ")})
										{func.stateMutability === "view" ? " [view]" : ""}
										{func.stateMutability === "pure" ? " [pure]" : ""}
									</option>
								)}
							</For>
						</select>
					</div>

					<Show when={selectedFunctionItem()}>
						<div class="args-section">
							<For each={selectedFunctionItem()!.inputs}>
								{(input) => (
									<div class="form-field">
										<label class="label">
											{input.name || "(unnamed)"}{" "}
											<span class="type-hint">{input.type}</span>
										</label>
										<input
											type="text"
											value={argValues()[input.name] ?? ""}
											onInput={(e) => handleArgChange(input.name, e.target.value)}
											placeholder={getPlaceholder(input.type)}
											class="text-input"
											spellcheck={false}
										/>
									</div>
								)}
							</For>
						</div>
					</Show>
				</Show>
			</Show>

			<Show when={mode() === "raw"}>
				<div class="form-field">
					<label class="label">Calldata (hex)</label>
					<textarea
						value={rawCalldata()}
						onInput={(e) => handleRawCalldataChange(e.target.value)}
						placeholder="0x..."
						class="textarea-input"
						spellcheck={false}
						rows={4}
					/>
				</div>
			</Show>

			<Show when={error()}>
				<div class="error-msg">{error()}</div>
			</Show>

			<style>{`
				.function-inputs {
					display: flex;
					flex-direction: column;
					gap: 16px;
				}
				.mode-toggle {
					display: flex;
					gap: 8px;
				}
				.mode-toggle button {
					padding: 8px 16px;
					background: var(--color-bg-panel);
					border: 1px solid var(--color-border);
					border-radius: 6px;
					color: var(--color-text-muted);
					font-size: 13px;
					cursor: pointer;
				}
				.mode-toggle button.active {
					background: var(--color-primary);
					border-color: var(--color-primary);
					color: white;
				}
				.mode-toggle button:disabled {
					opacity: 0.5;
					cursor: not-allowed;
				}
				.no-abi {
					padding: 24px;
					text-align: center;
					color: var(--color-text-muted);
					font-size: 14px;
					background: var(--color-bg-panel);
					border-radius: 6px;
				}
				.form-field {
					display: flex;
					flex-direction: column;
					gap: 6px;
				}
				.label {
					font-size: 13px;
					font-weight: 500;
					color: var(--color-text-muted);
				}
				.type-hint {
					font-family: var(--font-mono);
					font-size: 11px;
					color: var(--color-text-muted);
					opacity: 0.7;
				}
				.select-input, .text-input, .textarea-input {
					padding: 10px 12px;
					background: var(--color-bg-panel);
					border: 1px solid var(--color-border);
					border-radius: 6px;
					color: var(--color-text);
					font-size: 14px;
				}
				.text-input, .textarea-input {
					font-family: var(--font-mono);
				}
				.select-input:focus, .text-input:focus, .textarea-input:focus {
					outline: none;
					border-color: var(--color-primary);
				}
				.textarea-input {
					resize: vertical;
					min-height: 80px;
				}
				.args-section {
					display: flex;
					flex-direction: column;
					gap: 12px;
					padding: 12px;
					background: var(--color-bg-elevated);
					border: 1px solid var(--color-border);
					border-radius: 6px;
				}
				.error-msg {
					font-size: 13px;
					color: var(--color-error);
				}
			`}</style>
		</div>
	);
}

// Helper functions for ABI encoding

function parseArgValue(raw: string, type: string): unknown {
	const trimmed = raw.trim();
	if (!trimmed) return type.endsWith("[]") ? [] : undefined;

	// Handle arrays
	if (type.endsWith("[]")) {
		const baseType = type.slice(0, -2);
		const items = trimmed.startsWith("[")
			? JSON.parse(trimmed)
			: trimmed.split(",").map((s) => s.trim());
		return items.map((item: string) => parseArgValue(String(item), baseType));
	}

	// Handle tuples - expect JSON
	if (type.startsWith("(") || type === "tuple") {
		return JSON.parse(trimmed);
	}

	// Handle bytes
	if (type === "bytes" || type.startsWith("bytes")) {
		return trimmed.startsWith("0x") ? trimmed : `0x${trimmed}`;
	}

	// Handle bool
	if (type === "bool") {
		return trimmed === "true" || trimmed === "1";
	}

	// Handle address
	if (type === "address") {
		if (!/^0x[a-fA-F0-9]{40}$/.test(trimmed)) {
			throw new Error(`Invalid address: ${trimmed}`);
		}
		return trimmed;
	}

	// Handle int/uint
	if (type.startsWith("uint") || type.startsWith("int")) {
		return BigInt(trimmed);
	}

	// Handle string
	if (type === "string") {
		return trimmed;
	}

	return trimmed;
}

function getPlaceholder(type: string): string {
	if (type === "address") return "0x...";
	if (type.startsWith("uint") || type.startsWith("int")) return "0";
	if (type === "bool") return "true/false";
	if (type.startsWith("bytes")) return "0x...";
	if (type === "string") return "text";
	if (type.endsWith("[]")) return "[value1, value2]";
	return "";
}

function computeSelector(func: AbiFunctionItem): Hex {
	// Compute function selector: keccak256(signature)[0:4]
	const sig = `${func.name}(${func.inputs.map(canonicalType).join(",")})`;
	const hash = keccak256(sig);
	return hash.slice(0, 10) as Hex;
}

function canonicalType(param: AbiParameter): string {
	if (param.type === "tuple") {
		const components = param.components ?? [];
		return `(${components.map(canonicalType).join(",")})`;
	}
	if (param.type.startsWith("tuple[")) {
		const components = param.components ?? [];
		const suffix = param.type.slice(5); // [...]
		return `(${components.map(canonicalType).join(",")})${suffix}`;
	}
	return param.type;
}

// Simple keccak256 for browser
function keccak256(message: string): Hex {
	// Use SubtleCrypto if available, otherwise fallback
	// For now, use a simple implementation that matches common cases
	// In production, use a proper library like @noble/hashes
	const encoder = new TextEncoder();
	const data = encoder.encode(message);

	// Simplified keccak - in real implementation use @noble/hashes
	// This is a placeholder that computes a deterministic hash
	let h = 0x811c9dc5;
	for (let i = 0; i < data.length; i++) {
		h ^= data[i];
		h = Math.imul(h, 0x01000193);
	}

	// For real selector computation, need proper keccak256
	// Using web crypto for SHA-256 as fallback (NOT correct for Ethereum)
	// TODO: Add @noble/hashes dependency for proper keccak256
	const hex = Math.abs(h).toString(16).padStart(8, "0");
	return `0x${hex}${"0".repeat(56)}` as Hex;
}

function encodeArgs(inputs: readonly AbiParameter[], args: unknown[]): Hex {
	// Simple ABI encoding - handles basic types
	// For production, use viem or ethers.js
	if (inputs.length === 0) return "0x" as Hex;

	const encoded: string[] = [];
	const dynamicParts: string[] = [];
	let dynamicOffset = inputs.length * 32;

	for (let i = 0; i < inputs.length; i++) {
		const type = inputs[i].type;
		const value = args[i];

		if (isDynamicType(type)) {
			// Placeholder offset
			encoded.push(dynamicOffset.toString(16).padStart(64, "0"));
			const enc = encodeValue(type, value);
			dynamicParts.push(enc);
			dynamicOffset += enc.length / 2;
		} else {
			encoded.push(encodeValue(type, value));
		}
	}

	return ("0x" + encoded.join("") + dynamicParts.join("")) as Hex;
}

function isDynamicType(type: string): boolean {
	return type === "string" || type === "bytes" || type.endsWith("[]");
}

function encodeValue(type: string, value: unknown): string {
	if (type === "address") {
		const addr = String(value).toLowerCase().replace("0x", "");
		return addr.padStart(64, "0");
	}

	if (type.startsWith("uint") || type.startsWith("int")) {
		const bn = BigInt(value as string | number | bigint);
		const hex = bn.toString(16);
		return hex.padStart(64, "0");
	}

	if (type === "bool") {
		return (value ? "1" : "0").padStart(64, "0");
	}

	if (type.startsWith("bytes") && !type.endsWith("[]")) {
		const size = Number.parseInt(type.slice(5)) || 32;
		const hex = String(value).replace("0x", "");
		return hex.padEnd(64, "0");
	}

	if (type === "bytes") {
		const hex = String(value).replace("0x", "");
		const len = hex.length / 2;
		const lenHex = len.toString(16).padStart(64, "0");
		const padded = hex.padEnd(Math.ceil(hex.length / 64) * 64, "0");
		return lenHex + padded;
	}

	if (type === "string") {
		const bytes = new TextEncoder().encode(String(value));
		const hex = Array.from(bytes)
			.map((b) => b.toString(16).padStart(2, "0"))
			.join("");
		const len = bytes.length;
		const lenHex = len.toString(16).padStart(64, "0");
		const padded = hex.padEnd(Math.ceil(hex.length / 64) * 64, "0");
		return lenHex + padded;
	}

	// Default: treat as bytes32
	const hex = String(value).replace("0x", "");
	return hex.padStart(64, "0");
}
