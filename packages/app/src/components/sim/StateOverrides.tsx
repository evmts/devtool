import type { Address, Hex, StateOverrides as StateOverridesType } from '@devtool/shared';
import { Show, createEffect, createSignal, on } from 'solid-js';

export type StateOverridesProps = {
	value: StateOverridesType | undefined;
	onChange: (overrides: StateOverridesType | undefined) => void;
};

export default function StateOverrides(props: StateOverridesProps) {
	const [expanded, setExpanded] = createSignal(false);
	const [jsonInput, setJsonInput] = createSignal(props.value ? formatOverrides(props.value) : '');
	const [error, setError] = createSignal<string | undefined>();

	// Sync jsonInput when props.value changes externally
	// Use on() to only track props.value, not jsonInput
	createEffect(
		on(
			() => props.value,
			(newValue, prevValue) => {
				// Skip initial run (prevValue undefined on mount) and same-value updates
				if (prevValue === undefined && newValue === undefined) return;
				if (newValue === prevValue) return;

				const formatted = newValue ? formatOverrides(newValue) : '';
				setJsonInput(formatted);
				setError(undefined);
			},
			{ defer: true } // Don't run on initial mount
		)
	);

	function handleInputChange(value: string) {
		setJsonInput(value);

		const trimmed = value.trim();
		if (!trimmed) {
			setError(undefined);
			props.onChange(undefined);
			return;
		}

		try {
			const parsed = JSON.parse(trimmed);
			const validated = validateOverrides(parsed);
			setError(undefined);
			props.onChange(validated);
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Invalid JSON');
		}
	}

	function insertTemplate() {
		const template = JSON.stringify(
			{
				'0x0000000000000000000000000000000000000000': {
					balance: '0x1000000000000000000',
					nonce: '0x1',
					code: '0x',
					stateDiff: {
						'0x0000000000000000000000000000000000000000000000000000000000000000':
							'0x0000000000000000000000000000000000000000000000000000000000000001',
					},
				},
			},
			null,
			2
		);
		setJsonInput(template);
		handleInputChange(template);
	}

	function formatJson() {
		const trimmed = jsonInput().trim();
		if (!trimmed) return;

		try {
			const parsed = JSON.parse(trimmed);
			const formatted = JSON.stringify(parsed, null, 2);
			setJsonInput(formatted);
		} catch {
			// Keep current on error
		}
	}

	return (
		<div class="overrides-container">
			<button
				type="button"
				class="btn overrides-toggle-btn"
				onClick={() => setExpanded(!expanded())}
			>
				<svg
					aria-hidden="true"
					width="16"
					height="16"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					style={{
						transform: expanded() ? 'rotate(90deg)' : 'rotate(0deg)',
						transition: 'transform 0.2s ease',
					}}
				>
					<path d="M9 18l6-6-6-6" />
				</svg>
				State Overrides
				<Show when={props.value}>
					<span class="badge badge-primary" style={{ 'margin-left': 'auto' }}>
						Active
					</span>
				</Show>
			</button>

			<Show when={expanded()}>
				<div class="overrides-editor">
					<div class="overrides-toolbar">
						<button type="button" onClick={insertTemplate} class="btn">
							Insert Template
						</button>
						<button type="button" onClick={formatJson} class="btn">
							Format JSON
						</button>
					</div>

					<textarea
						value={jsonInput()}
						onInput={(e) => handleInputChange(e.target.value)}
						placeholder='{"0xAddress": {"balance": "0x...", "nonce": "0x...", "code": "0x...", "stateDiff": {...}}}'
						class="form-input"
						spellcheck={false}
						rows={10}
						style={{ resize: 'vertical', 'min-height': '150px' }}
					/>

					<Show when={error()}>
						<div class="form-error-hint">{error()}</div>
					</Show>

					<div class="overrides-help">
						<p>Override account state for simulation:</p>
						<ul>
							<li>
								<code>balance</code> - Account balance in wei (hex)
							</li>
							<li>
								<code>nonce</code> - Account nonce (hex)
							</li>
							<li>
								<code>code</code> - Contract bytecode (hex)
							</li>
							<li>
								<code>state</code> - Full storage replacement
							</li>
							<li>
								<code>stateDiff</code> - Partial storage override
							</li>
						</ul>
					</div>
				</div>
			</Show>
		</div>
	);
}

function formatOverrides(overrides: StateOverridesType): string {
	// Convert bigint values to hex strings for JSON
	const serializable: Record<string, unknown> = {};

	for (const [address, override] of Object.entries(overrides)) {
		const entry: Record<string, unknown> = {};

		if (override.balance !== undefined) {
			entry.balance = `0x${override.balance.toString(16)}`;
		}
		if (override.nonce !== undefined) {
			entry.nonce = `0x${override.nonce.toString(16)}`;
		}
		if (override.code !== undefined) {
			entry.code = override.code;
		}
		if (override.state !== undefined) {
			entry.state = override.state;
		}
		if (override.stateDiff !== undefined) {
			entry.stateDiff = override.stateDiff;
		}

		serializable[address] = entry;
	}

	return JSON.stringify(serializable, null, 2);
}

function validateOverrides(parsed: unknown): StateOverridesType {
	if (typeof parsed !== 'object' || parsed === null) {
		throw new Error('Must be an object');
	}

	const result: Record<
		Address,
		{
			balance?: bigint;
			nonce?: bigint;
			code?: Hex;
			state?: Record<Hex, Hex>;
			stateDiff?: Record<Hex, Hex>;
		}
	> = {};

	for (const [address, override] of Object.entries(parsed)) {
		// Validate address
		if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
			throw new Error(`Invalid address: ${address}`);
		}

		if (typeof override !== 'object' || override === null) {
			throw new Error(`Invalid override for ${address}`);
		}

		const entry: {
			balance?: bigint;
			nonce?: bigint;
			code?: Hex;
			state?: Record<Hex, Hex>;
			stateDiff?: Record<Hex, Hex>;
		} = {};
		const o = override as Record<string, unknown>;

		if (o.balance !== undefined) {
			if (typeof o.balance !== 'string' || !o.balance.startsWith('0x')) {
				throw new Error(`Invalid balance for ${address}`);
			}
			entry.balance = BigInt(o.balance);
		}

		if (o.nonce !== undefined) {
			if (typeof o.nonce !== 'string' || !o.nonce.startsWith('0x')) {
				throw new Error(`Invalid nonce for ${address}`);
			}
			entry.nonce = BigInt(o.nonce);
		}

		if (o.code !== undefined) {
			if (typeof o.code !== 'string' || !/^0x[a-fA-F0-9]*$/.test(o.code)) {
				throw new Error(`Invalid code for ${address}`);
			}
			// Validate even length for bytecode
			if ((o.code.length - 2) % 2 !== 0) {
				throw new Error(`Code must have even hex length for ${address}`);
			}
			entry.code = o.code as Hex;
		}

		if (o.state !== undefined) {
			entry.state = validateStorageMap(o.state, address, 'state');
		}

		if (o.stateDiff !== undefined) {
			entry.stateDiff = validateStorageMap(o.stateDiff, address, 'stateDiff');
		}

		result[address as Address] = entry;
	}

	return result as StateOverridesType;
}

function validateStorageMap(value: unknown, address: string, field: string): Record<Hex, Hex> {
	if (typeof value !== 'object' || value === null) {
		throw new Error(`Invalid ${field} for ${address}`);
	}

	const result: Record<Hex, Hex> = {};

	for (const [slot, val] of Object.entries(value)) {
		if (!/^0x[a-fA-F0-9]{64}$/.test(slot)) {
			throw new Error(`Invalid slot key in ${field} for ${address}: ${slot}`);
		}
		if (typeof val !== 'string' || !/^0x[a-fA-F0-9]{64}$/.test(val)) {
			throw new Error(`Invalid slot value in ${field} for ${address}`);
		}
		result[slot as Hex] = val as Hex;
	}

	return result;
}
