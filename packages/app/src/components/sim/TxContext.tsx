import type { Address } from '@devtool/shared';
import { Show, createSignal } from 'solid-js';

export type TxContextProps = {
	from: Address | undefined;
	value: bigint | undefined;
	gas: bigint | undefined;
	onFromChange: (from: Address | undefined) => void;
	onValueChange: (value: bigint | undefined) => void;
	onGasChange: (gas: bigint | undefined) => void;
};

export default function TxContext(props: TxContextProps) {
	const [fromInput, setFromInput] = createSignal(props.from ?? '');
	const [valueInput, setValueInput] = createSignal(
		props.value !== undefined ? formatWei(props.value) : ''
	);
	const [gasInput, setGasInput] = createSignal(props.gas !== undefined ? props.gas.toString() : '');
	const [fromError, setFromError] = createSignal<string | undefined>();
	const [valueError, setValueError] = createSignal<string | undefined>();
	const [gasError, setGasError] = createSignal<string | undefined>();
	const [valueUnit, setValueUnit] = createSignal<'eth' | 'wei'>('eth');

	function handleFromChange(value: string) {
		setFromInput(value);
		const trimmed = value.trim();

		if (!trimmed) {
			setFromError(undefined);
			props.onFromChange(undefined);
			return;
		}

		if (!/^0x[a-fA-F0-9]{40}$/.test(trimmed)) {
			setFromError('Invalid address');
			return;
		}

		setFromError(undefined);
		props.onFromChange(trimmed as Address);
	}

	function handleValueChange(input: string) {
		setValueInput(input);
		const trimmed = input.trim();

		if (!trimmed) {
			setValueError(undefined);
			props.onValueChange(undefined);
			return;
		}

		try {
			const wei = valueUnit() === 'eth' ? parseEthToWei(trimmed) : BigInt(trimmed);
			if (wei < 0n) {
				setValueError('Must be positive');
				return;
			}
			setValueError(undefined);
			props.onValueChange(wei);
		} catch {
			setValueError('Invalid value');
		}
	}

	function handleGasChange(input: string) {
		setGasInput(input);
		const trimmed = input.trim();

		if (!trimmed) {
			setGasError(undefined);
			props.onGasChange(undefined);
			return;
		}

		try {
			const gas = BigInt(trimmed);
			if (gas < 0n) {
				setGasError('Must be positive');
				return;
			}
			setGasError(undefined);
			props.onGasChange(gas);
		} catch {
			setGasError('Invalid gas limit');
		}
	}

	function handleUnitChange(unit: 'eth' | 'wei') {
		// Convert current value to new unit for display
		const currentValue = valueInput();
		const prevUnit = valueUnit();
		setValueUnit(unit);

		if (!currentValue) return;

		try {
			let wei: bigint;
			if (prevUnit === 'eth') {
				// Was ETH, convert to wei
				wei = parseEthToWei(currentValue);
				if (unit === 'wei') {
					setValueInput(wei.toString());
				}
			} else {
				// Was wei
				wei = BigInt(currentValue);
				if (unit === 'eth') {
					setValueInput(formatWei(wei));
				}
			}
			// Re-emit the value to ensure parent is synced
			if (wei >= 0n) {
				props.onValueChange(wei);
			}
		} catch {
			// Keep current input on error
		}
	}

	return (
		<div class="d-flex" style={{ 'flex-direction': 'column', gap: '16px' }}>
			<div class="form-field">
				<label class="form-label" for="tx-context-from">
					From Address
				</label>
				<input
					id="tx-context-from"
					type="text"
					value={fromInput()}
					onInput={(e) => handleFromChange(e.target.value)}
					placeholder="0x... (caller address)"
					class="form-input"
					spellcheck={false}
				/>
				<Show when={fromError()}>
					<span class="form-error-hint">{fromError()}</span>
				</Show>
				<span class="form-hint">Leave empty to use zero address</span>
			</div>

			<div class="form-field">
				<label class="form-label" for="tx-context-value">
					Value
				</label>
				<div class="value-input-group">
					<input
						id="tx-context-value"
						type="text"
						value={valueInput()}
						onInput={(e) => handleValueChange(e.target.value)}
						placeholder={valueUnit() === 'eth' ? '0.0' : '0'}
						class="form-input"
						spellcheck={false}
					/>
					<div class="value-input-toggle">
						<button
							type="button"
							class="btn"
							classList={{ active: valueUnit() === 'eth' }}
							onClick={() => handleUnitChange('eth')}
						>
							ETH
						</button>
						<button
							type="button"
							class="btn"
							classList={{ active: valueUnit() === 'wei' }}
							onClick={() => handleUnitChange('wei')}
						>
							Wei
						</button>
					</div>
				</div>
				<Show when={valueError()}>
					<span class="form-error-hint">{valueError()}</span>
				</Show>
			</div>

			<div class="form-field">
				<label class="form-label" for="tx-context-gas">
					Gas Limit (optional)
				</label>
				<input
					id="tx-context-gas"
					type="text"
					value={gasInput()}
					onInput={(e) => handleGasChange(e.target.value)}
					placeholder="Auto-estimate"
					class="form-input"
					spellcheck={false}
				/>
				<Show when={gasError()}>
					<span class="form-error-hint">{gasError()}</span>
				</Show>
				<span class="form-hint">Leave empty for automatic gas estimation</span>
			</div>
		</div>
	);
}

// Helper functions for ETH/Wei conversion

const WEI_PER_ETH = 1_000_000_000_000_000_000n;

function parseEthToWei(eth: string): bigint {
	const trimmed = eth.trim();
	if (!trimmed || trimmed === '0') return 0n;

	// Handle decimal input
	const parts = trimmed.split('.');
	if (parts.length > 2) throw new Error('Invalid number');

	const whole = parts[0] ? BigInt(parts[0]) : 0n;
	let wei = whole * WEI_PER_ETH;

	if (parts.length === 2 && parts[1]) {
		const decimals = parts[1].padEnd(18, '0').slice(0, 18);
		wei += BigInt(decimals);
	}

	return wei;
}

function formatWei(wei: bigint): string {
	if (wei === 0n) return '0';

	const whole = wei / WEI_PER_ETH;
	const remainder = wei % WEI_PER_ETH;

	if (remainder === 0n) {
		return whole.toString();
	}

	// Format decimals, trimming trailing zeros
	const decimals = remainder.toString().padStart(18, '0');
	const trimmed = decimals.replace(/0+$/, '');

	return `${whole}.${trimmed}`;
}
