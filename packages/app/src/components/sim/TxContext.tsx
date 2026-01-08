import { createSignal, Show } from "solid-js";
import type { Address } from "@devtool/shared";

export type TxContextProps = {
	from: Address | undefined;
	value: bigint | undefined;
	gas: bigint | undefined;
	onFromChange: (from: Address | undefined) => void;
	onValueChange: (value: bigint | undefined) => void;
	onGasChange: (gas: bigint | undefined) => void;
};

export default function TxContext(props: TxContextProps) {
	const [fromInput, setFromInput] = createSignal(props.from ?? "");
	const [valueInput, setValueInput] = createSignal(
		props.value !== undefined ? formatWei(props.value) : ""
	);
	const [gasInput, setGasInput] = createSignal(
		props.gas !== undefined ? props.gas.toString() : ""
	);
	const [fromError, setFromError] = createSignal<string | undefined>();
	const [valueError, setValueError] = createSignal<string | undefined>();
	const [gasError, setGasError] = createSignal<string | undefined>();
	const [valueUnit, setValueUnit] = createSignal<"eth" | "wei">("eth");

	function handleFromChange(value: string) {
		setFromInput(value);
		const trimmed = value.trim();

		if (!trimmed) {
			setFromError(undefined);
			props.onFromChange(undefined);
			return;
		}

		if (!/^0x[a-fA-F0-9]{40}$/.test(trimmed)) {
			setFromError("Invalid address");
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
			const wei =
				valueUnit() === "eth" ? parseEthToWei(trimmed) : BigInt(trimmed);
			if (wei < 0n) {
				setValueError("Must be positive");
				return;
			}
			setValueError(undefined);
			props.onValueChange(wei);
		} catch {
			setValueError("Invalid value");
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
				setGasError("Must be positive");
				return;
			}
			setGasError(undefined);
			props.onGasChange(gas);
		} catch {
			setGasError("Invalid gas limit");
		}
	}

	function handleUnitChange(unit: "eth" | "wei") {
		// Convert current value to new unit for display
		const currentValue = valueInput();
		const prevUnit = valueUnit();
		setValueUnit(unit);

		if (!currentValue) return;

		try {
			let wei: bigint;
			if (prevUnit === "eth") {
				// Was ETH, convert to wei
				wei = parseEthToWei(currentValue);
				if (unit === "wei") {
					setValueInput(wei.toString());
				}
			} else {
				// Was wei
				wei = BigInt(currentValue);
				if (unit === "eth") {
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
		<div class="tx-context">
			<div class="form-field">
				<label class="label">From Address</label>
				<input
					type="text"
					value={fromInput()}
					onInput={(e) => handleFromChange(e.target.value)}
					placeholder="0x... (caller address)"
					class="text-input"
					spellcheck={false}
				/>
				<Show when={fromError()}>
					<span class="error-hint">{fromError()}</span>
				</Show>
				<span class="hint">Leave empty to use zero address</span>
			</div>

			<div class="form-field">
				<label class="label">Value</label>
				<div class="value-row">
					<input
						type="text"
						value={valueInput()}
						onInput={(e) => handleValueChange(e.target.value)}
						placeholder={valueUnit() === "eth" ? "0.0" : "0"}
						class="text-input value-input"
						spellcheck={false}
					/>
					<div class="unit-toggle">
						<button
							type="button"
							classList={{ active: valueUnit() === "eth" }}
							onClick={() => handleUnitChange("eth")}
						>
							ETH
						</button>
						<button
							type="button"
							classList={{ active: valueUnit() === "wei" }}
							onClick={() => handleUnitChange("wei")}
						>
							Wei
						</button>
					</div>
				</div>
				<Show when={valueError()}>
					<span class="error-hint">{valueError()}</span>
				</Show>
			</div>

			<div class="form-field">
				<label class="label">Gas Limit (optional)</label>
				<input
					type="text"
					value={gasInput()}
					onInput={(e) => handleGasChange(e.target.value)}
					placeholder="Auto-estimate"
					class="text-input"
					spellcheck={false}
				/>
				<Show when={gasError()}>
					<span class="error-hint">{gasError()}</span>
				</Show>
				<span class="hint">Leave empty for automatic gas estimation</span>
			</div>

			<style>{`
				.tx-context {
					display: flex;
					flex-direction: column;
					gap: 16px;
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
				.text-input {
					padding: 10px 12px;
					background: var(--color-bg-panel);
					border: 1px solid var(--color-border);
					border-radius: 6px;
					color: var(--color-text);
					font-family: var(--font-mono);
					font-size: 14px;
				}
				.text-input:focus {
					outline: none;
					border-color: var(--color-primary);
				}
				.text-input::placeholder {
					color: var(--color-text-muted);
					opacity: 0.6;
				}
				.value-row {
					display: flex;
					gap: 8px;
				}
				.value-input {
					flex: 1;
				}
				.unit-toggle {
					display: flex;
					border: 1px solid var(--color-border);
					border-radius: 6px;
					overflow: hidden;
				}
				.unit-toggle button {
					padding: 8px 12px;
					background: var(--color-bg-panel);
					border: none;
					color: var(--color-text-muted);
					font-size: 13px;
					cursor: pointer;
				}
				.unit-toggle button.active {
					background: var(--color-primary);
					color: white;
				}
				.unit-toggle button:first-child {
					border-right: 1px solid var(--color-border);
				}
				.hint {
					font-size: 12px;
					color: var(--color-text-muted);
					opacity: 0.7;
				}
				.error-hint {
					font-size: 12px;
					color: var(--color-error);
				}
			`}</style>
		</div>
	);
}

// Helper functions for ETH/Wei conversion

const WEI_PER_ETH = 1_000_000_000_000_000_000n;

function parseEthToWei(eth: string): bigint {
	const trimmed = eth.trim();
	if (!trimmed || trimmed === "0") return 0n;

	// Handle decimal input
	const parts = trimmed.split(".");
	if (parts.length > 2) throw new Error("Invalid number");

	const whole = parts[0] ? BigInt(parts[0]) : 0n;
	let wei = whole * WEI_PER_ETH;

	if (parts.length === 2 && parts[1]) {
		const decimals = parts[1].padEnd(18, "0").slice(0, 18);
		wei += BigInt(decimals);
	}

	return wei;
}

function formatWei(wei: bigint): string {
	if (wei === 0n) return "0";

	const whole = wei / WEI_PER_ETH;
	const remainder = wei % WEI_PER_ETH;

	if (remainder === 0n) {
		return whole.toString();
	}

	// Format decimals, trimming trailing zeros
	const decimals = remainder.toString().padStart(18, "0");
	const trimmed = decimals.replace(/0+$/, "");

	return `${whole}.${trimmed}`;
}
