import { createSignal, Show } from "solid-js";
import type { Address, Hex, Abi, StateOverrides as StateOverridesType } from "@devtool/shared";
import ContractSelector from "./ContractSelector";
import FunctionInputs from "./FunctionInputs";
import TxContext from "./TxContext";
import StateOverrides from "./StateOverrides";
import {
	generateSimId,
	saveSim,
	toSimulationRequest,
	type SimInput,
	type SimId,
} from "../../lib/sim-store";

export type SimFormProps = {
	onSimulate: (simId: SimId) => void;
};

export default function SimForm(props: SimFormProps) {
	// Form state
	const [contractAddress, setContractAddress] = createSignal<Address | undefined>();
	const [abi, setAbi] = createSignal<Abi | undefined>();
	const [contractName, setContractName] = createSignal<string | undefined>();
	const [calldata, setCalldata] = createSignal<Hex | undefined>();
	const [functionName, setFunctionName] = createSignal<string | undefined>();
	const [functionArgs, setFunctionArgs] = createSignal<unknown[] | undefined>();
	const [from, setFrom] = createSignal<Address | undefined>();
	const [value, setValue] = createSignal<bigint | undefined>();
	const [gas, setGas] = createSignal<bigint | undefined>();
	const [stateOverrides, setStateOverrides] = createSignal<StateOverridesType | undefined>();

	// UI state
	const [submitting, setSubmitting] = createSignal(false);
	const [error, setError] = createSignal<string | undefined>();

	function handleAbiLoaded(loadedAbi: Abi | undefined, name?: string) {
		setAbi(loadedAbi);
		setContractName(name);
		// Clear calldata when ABI changes
		setCalldata(undefined);
		setFunctionName(undefined);
		setFunctionArgs(undefined);
	}

	function handleCalldataChange(data: Hex | undefined, funcName?: string, args?: unknown[]) {
		setCalldata(data);
		setFunctionName(funcName);
		setFunctionArgs(args);
	}

	async function handleSubmit(e: Event) {
		e.preventDefault();

		// Validation
		if (!contractAddress()) {
			setError("Contract address is required");
			return;
		}

		if (!calldata()) {
			setError("Calldata is required - select a function or enter raw calldata");
			return;
		}

		setError(undefined);
		setSubmitting(true);

		try {
			// Build simulation input
			const input: SimInput = {
				to: contractAddress(),
				from: from(),
				data: calldata(),
				value: value(),
				gas: gas(),
				stateOverrides: stateOverrides(),
				abi: abi(),
				functionName: functionName(),
				args: functionArgs(),
			};

			// Generate ID and save
			const simId = generateSimId();
			const artifact = {
				id: simId,
				input,
				createdAt: Date.now(),
			};

			await saveSim(artifact);

			// Navigate to result page
			props.onSimulate(simId);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to start simulation");
		} finally {
			setSubmitting(false);
		}
	}

	function handleReset() {
		setContractAddress(undefined);
		setAbi(undefined);
		setContractName(undefined);
		setCalldata(undefined);
		setFunctionName(undefined);
		setFunctionArgs(undefined);
		setFrom(undefined);
		setValue(undefined);
		setGas(undefined);
		setStateOverrides(undefined);
		setError(undefined);
	}

	return (
		<form class="sim-form" onSubmit={handleSubmit}>
			<div class="form-grid">
				<div class="column left-column">
					<h3>Target & Inputs</h3>

					<ContractSelector
						value={contractAddress()}
						onChange={setContractAddress}
						onAbiLoaded={handleAbiLoaded}
					/>

					<div class="section-divider" />

					<FunctionInputs
						abi={abi()}
						onCalldataChange={handleCalldataChange}
					/>
				</div>

				<div class="column right-column">
					<h3>Transaction Context</h3>

					<TxContext
						from={from()}
						value={value()}
						gas={gas()}
						onFromChange={setFrom}
						onValueChange={setValue}
						onGasChange={setGas}
					/>

					<div class="section-divider" />

					<h4>Advanced</h4>
					<StateOverrides
						value={stateOverrides()}
						onChange={setStateOverrides}
					/>
				</div>
			</div>

			<Show when={error()}>
				<div class="form-error">{error()}</div>
			</Show>

			<div class="form-actions">
				<button
					type="button"
					onClick={handleReset}
					class="btn-secondary"
					disabled={submitting()}
				>
					Reset
				</button>
				<button
					type="submit"
					class="btn-primary"
					disabled={submitting() || !contractAddress() || !calldata()}
				>
					{submitting() ? "Simulating..." : "Simulate"}
				</button>
			</div>

			<style>{`
				.sim-form {
					display: flex;
					flex-direction: column;
					gap: 24px;
				}
				.form-grid {
					display: grid;
					grid-template-columns: 1fr 1fr;
					gap: 32px;
				}
				@media (max-width: 900px) {
					.form-grid {
						grid-template-columns: 1fr;
					}
				}
				.column {
					display: flex;
					flex-direction: column;
					gap: 16px;
				}
				.column h3 {
					font-size: 16px;
					font-weight: 600;
					margin: 0 0 8px 0;
				}
				.column h4 {
					font-size: 14px;
					font-weight: 500;
					color: var(--color-text-muted);
					margin: 0;
				}
				.section-divider {
					height: 1px;
					background: var(--color-border);
					margin: 8px 0;
				}
				.form-error {
					padding: 12px 16px;
					background: color-mix(in srgb, var(--color-error) 10%, transparent);
					border: 1px solid var(--color-error);
					border-radius: 6px;
					color: var(--color-error);
					font-size: 14px;
				}
				.form-actions {
					display: flex;
					justify-content: flex-end;
					gap: 12px;
					padding-top: 8px;
					border-top: 1px solid var(--color-border);
				}
				.btn-primary, .btn-secondary {
					padding: 12px 24px;
					border-radius: 6px;
					font-size: 14px;
					font-weight: 500;
					cursor: pointer;
					transition: background 0.15s ease;
				}
				.btn-primary {
					background: var(--color-primary);
					border: 1px solid var(--color-primary);
					color: white;
				}
				.btn-primary:hover:not(:disabled) {
					background: color-mix(in srgb, var(--color-primary) 85%, white);
				}
				.btn-primary:disabled {
					opacity: 0.5;
					cursor: not-allowed;
				}
				.btn-secondary {
					background: var(--color-bg-panel);
					border: 1px solid var(--color-border);
					color: var(--color-text);
				}
				.btn-secondary:hover:not(:disabled) {
					background: var(--color-bg-elevated);
				}
				.btn-secondary:disabled {
					opacity: 0.5;
					cursor: not-allowed;
				}
			`}</style>
		</form>
	);
}
