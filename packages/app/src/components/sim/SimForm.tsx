import { createSignal, Show } from "solid-js";
import type { Address, Hex, Abi, StateOverrides as StateOverridesType } from "@devtool/shared";
import ContractSelector from "./ContractSelector";
import FunctionInputs from "./FunctionInputs";
import TxContext from "./TxContext";
import StateOverrides from "./StateOverrides";
import {
	generateSimId,
	saveSim,
	type SimInput,
	type SimId,
} from "../../lib/sim-store";

export type SimFormProps = {
	/** Optional callback - if not provided, navigates directly */
	onSimulate?: (simId: SimId) => void;
	defaults?: Partial<SimInput>;
};

export default function SimForm(props: SimFormProps) {
	// Form state
	const [contractAddress, setContractAddress] = createSignal<Address | undefined>();
	const [abi, setAbi] = createSignal<Abi | undefined>();
	const [calldata, setCalldata] = createSignal<Hex | undefined>();
	const [functionName, setFunctionName] = createSignal<string | undefined>();
	const [functionArgs, setFunctionArgs] = createSignal<unknown[] | undefined>();
	const [from, setFrom] = createSignal<Address | undefined>();
	const [value, setValue] = createSignal<bigint | undefined>();
	const [gas, setGas] = createSignal<bigint | undefined>();
	const [gasPrice, setGasPrice] = createSignal<bigint | undefined>();
	const [stateOverrides, setStateOverrides] = createSignal<StateOverridesType | undefined>();

	// UI state
	const [submitting, setSubmitting] = createSignal(false);
	const [error, setError] = createSignal<string | undefined>();

	function handleAbiLoaded(loadedAbi: Abi | undefined, _name?: string) {
		setAbi(loadedAbi);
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
			// Use callback if provided, otherwise navigate directly
			// (Astro can't serialize functions across client/server boundary)
			if (props.onSimulate) {
				props.onSimulate(simId);
			} else {
				window.location.href = `/app/sim/${simId}`;
			}
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to start simulation");
		} finally {
			setSubmitting(false);
		}
	}

	function handleReset() {
		setContractAddress(undefined);
		setAbi(undefined);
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
		<form class="d-flex" style={{'flex-direction': 'column', 'gap': '24px'}} onSubmit={handleSubmit}>
			<div class="form-grid">
				<div class="form-grid-col d-flex" style={{'flex-direction': 'column', 'gap': '16px'}}>
					<h3>Target & Inputs</h3>

					<ContractSelector
						value={contractAddress()}
						onChange={setContractAddress}
						onAbiLoaded={handleAbiLoaded}
					/>

					<div class="form-section-divider" />

					<FunctionInputs
						abi={abi()}
						onCalldataChange={handleCalldataChange}
					/>
				</div>

				<div class="form-grid-col d-flex" style={{'flex-direction': 'column', 'gap': '16px'}}>
					<h3>Transaction Context</h3>

					<TxContext
						from={from()}
						value={value()}
						gas={gas()}
						gasPrice={gasPrice()}
						onFromChange={setFrom}
						onValueChange={setValue}
						onGasChange={setGas}
						onGasPriceChange={setGasPrice}
					/>

					<div class="form-section-divider" />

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
					class="btn"
					disabled={submitting()}
				>
					Reset
				</button>
				<button
					type="submit"
					class="btn primary"
					disabled={submitting() || !contractAddress() || !calldata()}
				>
					{submitting() ? "Simulating..." : "Simulate"}
				</button>
			</div>
		</form>
	);
}
