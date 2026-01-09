import type { Abi, AbiFunctionItem, AbiParameter, Hex } from '@devtool/shared';
import { For, Show, createEffect, createMemo, createSignal } from 'solid-js';
import { keccak256, toHex } from 'viem';

export type FunctionInputsProps = {
	abi: Abi | undefined;
	onCalldataChange: (data: Hex | undefined, functionName?: string, args?: unknown[]) => void;
	defaultFunctionName?: string;
	defaultArgs?: unknown[];
	defaultCalldata?: Hex;
};

type InputMode = 'function' | 'raw';

export default function FunctionInputs(props: FunctionInputsProps) {
	const [mode, setMode] = createSignal<InputMode>('function');
	const [selectedFunction, setSelectedFunction] = createSignal<string | undefined>();
	const [argValues, setArgValues] = createSignal<Record<string, string>>({});
	const [rawCalldata, setRawCalldata] = createSignal('');
	const [error, setError] = createSignal<string | undefined>();
	const [initialized, setInitialized] = createSignal(false);

	// Filter to only callable functions (non-view unless we want read simulation)
	const functions = createMemo(() => {
		if (!props.abi) return [];
		return props.abi.filter(
			(item): item is AbiFunctionItem =>
				item.type === 'function' &&
				(item.stateMutability === 'nonpayable' || item.stateMutability === 'payable')
		);
	});

	// All functions including view (for read simulations)
	const allFunctions = createMemo(() => {
		if (!props.abi) return [];
		return props.abi.filter((item): item is AbiFunctionItem => item.type === 'function');
	});

	const selectedFunctionItem = createMemo(() => {
		const name = selectedFunction();
		if (!name) return undefined;
		return allFunctions().find((f) => f.name === name);
	});

	createEffect(() => {
		if (initialized()) return;

		if (props.defaultCalldata) {
			setMode('raw');
			setRawCalldata(props.defaultCalldata);
			handleRawCalldataChange(props.defaultCalldata);
			setInitialized(true);
			return;
		}

		if (props.defaultFunctionName && props.abi) {
			setMode('function');
			setSelectedFunction(props.defaultFunctionName);
			const func = allFunctions().find((f) => f.name === props.defaultFunctionName);
			if (func) {
				const values: Record<string, string> = {};
				func.inputs.forEach((input, index) => {
					const val = props.defaultArgs?.[index];
					values[input.name] = val === undefined ? '' : String(val);
				});
				setArgValues(values);
				updateCalldata(props.defaultFunctionName, values);
				setInitialized(true);
			}
		}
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
				const raw = values[input.name] ?? '';
				return parseArgValue(raw, input.type);
			});

			// Encode using ABI - simple implementation for common types
			const selector = computeSelector(func);
			const encoded = encodeArgs(func.inputs, args);
			const calldata = (selector + encoded.slice(2)) as Hex;

			setError(undefined);
			props.onCalldataChange(calldata, funcName, args);
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Invalid arguments');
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
			setError('Invalid hex format');
			props.onCalldataChange(undefined);
			return;
		}

		setError(undefined);
		props.onCalldataChange(trimmed as Hex);
	}

	function handleModeChange(newMode: InputMode) {
		setMode(newMode);
		setError(undefined);
		if (newMode === 'raw') {
			setSelectedFunction(undefined);
			setArgValues({});
		} else {
			setRawCalldata('');
		}
		props.onCalldataChange(undefined);
	}

	return (
		<div class="d-flex" style={{ 'flex-direction': 'column', gap: '16px' }}>
			<div class="view-toggle" style={{ gap: '8px' }}>
				<button
					type="button"
					class="btn"
					classList={{ active: mode() === 'function' }}
					onClick={() => handleModeChange('function')}
					disabled={!props.abi}
				>
					Function
				</button>
				<button
					type="button"
					class="btn"
					classList={{ active: mode() === 'raw' }}
					onClick={() => handleModeChange('raw')}
				>
					Raw Calldata
				</button>
			</div>

			<Show when={mode() === 'function'}>
				<Show
					when={props.abi}
					fallback={
						<div
							class="text-center text-muted"
							style={{
								padding: '24px',
								background: 'var(--color-bg-panel)',
								'border-radius': 'var(--border-radius)',
							}}
						>
							Fetch ABI above to select functions
						</div>
					}
				>
					<div class="form-field">
						<label class="form-label">
							Function
							<select
								value={selectedFunction() ?? ''}
								onChange={(e) => handleFunctionChange(e.target.value)}
								class="form-input"
							>
								<option value="">Select a function...</option>
								<For each={allFunctions()}>
									{(func) => (
										<option value={func.name}>
											{func.name}({func.inputs.map((i) => i.type).join(', ')})
											{func.stateMutability === 'view' ? ' [view]' : ''}
											{func.stateMutability === 'pure' ? ' [pure]' : ''}
										</option>
									)}
								</For>
							</select>
						</label>
					</div>

					<Show when={selectedFunctionItem()}>
						<div class="args-section">
							<For each={selectedFunctionItem()?.inputs}>
								{(input) => (
									<div class="form-field">
										<label class="form-label">
											{input.name || '(unnamed)'}{' '}
											<span class="form-field-type-hint">{input.type}</span>
											<input
												type="text"
												value={argValues()[input.name] ?? ''}
												onInput={(e) => handleArgChange(input.name, e.target.value)}
												placeholder={getPlaceholder(input.type)}
												class="form-input"
												spellcheck={false}
											/>
										</label>
									</div>
								)}
							</For>
						</div>
					</Show>
				</Show>
			</Show>

			<Show when={mode() === 'raw'}>
				<div class="form-field">
					<label class="form-label">
						Calldata (hex)
						<textarea
							value={rawCalldata()}
							onInput={(e) => handleRawCalldataChange(e.target.value)}
							placeholder="0x..."
							class="form-input"
							spellcheck={false}
							rows={4}
							style={{ resize: 'vertical', 'min-height': '80px' }}
						/>
					</label>
				</div>
			</Show>

			<Show when={error()}>
				<div class="form-error" style={{ 'font-size': '13px', padding: '8px 12px' }}>
					{error()}
				</div>
			</Show>
		</div>
	);
}

// Helper functions for ABI encoding

function parseArgValue(raw: string, type: string): unknown {
	const trimmed = raw.trim();
	if (!trimmed) return type.endsWith('[]') ? [] : undefined;

	// Handle arrays
	if (type.endsWith('[]')) {
		const baseType = type.slice(0, -2);
		const items = trimmed.startsWith('[')
			? JSON.parse(trimmed)
			: trimmed.split(',').map((s) => s.trim());
		return items.map((item: string) => parseArgValue(String(item), baseType));
	}

	// Handle tuples - expect JSON
	if (type.startsWith('(') || type === 'tuple') {
		return JSON.parse(trimmed);
	}

	// Handle bytes
	if (type === 'bytes' || type.startsWith('bytes')) {
		return trimmed.startsWith('0x') ? trimmed : `0x${trimmed}`;
	}

	// Handle bool
	if (type === 'bool') {
		return trimmed === 'true' || trimmed === '1';
	}

	// Handle address
	if (type === 'address') {
		if (!/^0x[a-fA-F0-9]{40}$/.test(trimmed)) {
			throw new Error(`Invalid address: ${trimmed}`);
		}
		return trimmed;
	}

	// Handle int/uint
	if (type.startsWith('uint') || type.startsWith('int')) {
		return BigInt(trimmed);
	}

	// Handle string
	if (type === 'string') {
		return trimmed;
	}

	return trimmed;
}

function getPlaceholder(type: string): string {
	if (type === 'address') return '0x...';
	if (type.startsWith('uint') || type.startsWith('int')) return '0';
	if (type === 'bool') return 'true/false';
	if (type.startsWith('bytes')) return '0x...';
	if (type === 'string') return 'text';
	if (type.endsWith('[]')) return '[value1, value2]';
	return '';
}

function computeSelector(func: AbiFunctionItem): Hex {
	// Compute function selector: keccak256(signature)[0:4]
	const sig = `${func.name}(${func.inputs.map(canonicalType).join(',')})`;
	const hash = hashString(sig);
	return hash.slice(0, 10) as Hex;
}

function canonicalType(param: AbiParameter): string {
	if (param.type === 'tuple') {
		const components = param.components ?? [];
		return `(${components.map(canonicalType).join(',')})`;
	}
	if (param.type.startsWith('tuple[')) {
		const components = param.components ?? [];
		const suffix = param.type.slice(5); // [...]
		return `(${components.map(canonicalType).join(',')})${suffix}`;
	}
	return param.type;
}

/** Compute keccak256 hash of a string (UTF-8 encoded) */
function hashString(message: string): Hex {
	return keccak256(toHex(message)) as Hex;
}

function encodeArgs(inputs: readonly AbiParameter[], args: unknown[]): Hex {
	// Simple ABI encoding - handles basic types
	// For production, use viem or ethers.js
	if (inputs.length === 0) return '0x' as Hex;

	const encoded: string[] = [];
	const dynamicParts: string[] = [];
	let dynamicOffset = inputs.length * 32;

	for (let i = 0; i < inputs.length; i++) {
		const type = inputs[i].type;
		const value = args[i];

		if (isDynamicType(type)) {
			// Placeholder offset
			encoded.push(dynamicOffset.toString(16).padStart(64, '0'));
			const enc = encodeValue(type, value);
			dynamicParts.push(enc);
			dynamicOffset += enc.length / 2;
		} else {
			encoded.push(encodeValue(type, value));
		}
	}

	return `0x${encoded.join('')}${dynamicParts.join('')}` as Hex;
}

function isDynamicType(type: string): boolean {
	return type === 'string' || type === 'bytes' || type.endsWith('[]');
}

function encodeValue(type: string, value: unknown): string {
	if (type === 'address') {
		const addr = String(value).toLowerCase().replace('0x', '');
		return addr.padStart(64, '0');
	}

	if (type.startsWith('uint') || type.startsWith('int')) {
		const bn = BigInt(value as string | number | bigint);
		const hex = bn.toString(16);
		return hex.padStart(64, '0');
	}

	if (type === 'bool') {
		return (value ? '1' : '0').padStart(64, '0');
	}

	if (type.startsWith('bytes') && !type.endsWith('[]')) {
		const size = Number.parseInt(type.slice(5)) || 32;
		const hex = String(value).replace('0x', '');
		return hex.padEnd(64, '0');
	}

	if (type === 'bytes') {
		const hex = String(value).replace('0x', '');
		const len = hex.length / 2;
		const lenHex = len.toString(16).padStart(64, '0');
		const padded = hex.padEnd(Math.ceil(hex.length / 64) * 64, '0');
		return lenHex + padded;
	}

	if (type === 'string') {
		const bytes = new TextEncoder().encode(String(value));
		const hex = Array.from(bytes)
			.map((b) => b.toString(16).padStart(2, '0'))
			.join('');
		const len = bytes.length;
		const lenHex = len.toString(16).padStart(64, '0');
		const padded = hex.padEnd(Math.ceil(hex.length / 64) * 64, '0');
		return lenHex + padded;
	}

	// Default: treat as bytes32
	const hex = String(value).replace('0x', '');
	return hex.padStart(64, '0');
}
