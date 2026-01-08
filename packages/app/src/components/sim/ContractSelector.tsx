import { createSignal, Show } from "solid-js";
import type { Address, Abi, ContractArtifact } from "@devtool/shared";

export type ContractSelectorProps = {
	value: Address | undefined;
	onChange: (address: Address | undefined) => void;
	onAbiLoaded: (abi: Abi | undefined, name?: string) => void;
};

export default function ContractSelector(props: ContractSelectorProps) {
	const [input, setInput] = createSignal(props.value ?? "");
	const [loading, setLoading] = createSignal(false);
	const [error, setError] = createSignal<string | undefined>();
	const [contractName, setContractName] = createSignal<string | undefined>();
	const [verified, setVerified] = createSignal<boolean | undefined>();

	async function fetchAbi(address: string) {
		if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) {
			setError("Invalid address format");
			setVerified(undefined);
			setContractName(undefined);
			props.onAbiLoaded(undefined);
			return;
		}

		setLoading(true);
		setError(undefined);
		setContractName(undefined);
		setVerified(undefined);

		try {
			const res = await fetch(`/api/contracts/8453/${address}`);
			if (!res.ok) {
				if (res.status === 404) {
					setError("Contract not found or not verified");
					setVerified(false);
				} else {
					setError(`Failed to fetch ABI: ${res.status}`);
				}
				props.onAbiLoaded(undefined);
				return;
			}

			const artifact: ContractArtifact = await res.json();
			setVerified(artifact.verified);
			setContractName(artifact.name);

			if (artifact.abi) {
				props.onAbiLoaded(artifact.abi, artifact.name);
			} else {
				setError("Contract not verified - ABI unavailable");
				props.onAbiLoaded(undefined);
			}
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to fetch ABI");
			props.onAbiLoaded(undefined);
		} finally {
			setLoading(false);
		}
	}

	function handleInput(e: InputEvent) {
		const target = e.target as HTMLInputElement;
		const value = target.value.trim();
		setInput(value);

		// Clear previous state
		setError(undefined);
		setContractName(undefined);
		setVerified(undefined);

		if (!value) {
			props.onChange(undefined);
			props.onAbiLoaded(undefined);
		}
	}

	function handleBlur() {
		const value = input();
		if (value && /^0x[a-fA-F0-9]{40}$/.test(value)) {
			props.onChange(value as Address);
		}
	}

	function handleFetchAbi() {
		const value = input();
		if (value) {
			fetchAbi(value);
		}
	}

	function handleKeyDown(e: KeyboardEvent) {
		if (e.key === "Enter") {
			e.preventDefault();
			handleBlur();
			handleFetchAbi();
		}
	}

	return (
		<div class="contract-selector">
			<label class="label">Contract Address</label>
			<div class="input-row">
				<input
					type="text"
					value={input()}
					onInput={handleInput}
					onBlur={handleBlur}
					onKeyDown={handleKeyDown}
					placeholder="0x..."
					class="address-input"
					spellcheck={false}
				/>
				<button
					type="button"
					onClick={handleFetchAbi}
					disabled={loading() || !input()}
					class="fetch-btn"
				>
					{loading() ? "Loading..." : "Fetch ABI"}
				</button>
			</div>

			<Show when={error()}>
				<div class="error-msg">{error()}</div>
			</Show>

			<Show when={verified() !== undefined}>
				<div class="status-row">
					<span
						class="status-badge"
						classList={{ verified: verified(), unverified: !verified() }}
					>
						{verified() ? "Verified" : "Unverified"}
					</span>
					<Show when={contractName()}>
						<span class="contract-name">{contractName()}</span>
					</Show>
				</div>
			</Show>

			<style>{`
				.contract-selector {
					display: flex;
					flex-direction: column;
					gap: 8px;
				}
				.label {
					font-size: 13px;
					font-weight: 500;
					color: var(--color-text-muted);
				}
				.input-row {
					display: flex;
					gap: 8px;
				}
				.address-input {
					flex: 1;
					padding: 10px 12px;
					background: var(--color-bg-panel);
					border: 1px solid var(--color-border);
					border-radius: 6px;
					color: var(--color-text);
					font-family: var(--font-mono);
					font-size: 14px;
				}
				.address-input:focus {
					outline: none;
					border-color: var(--color-primary);
				}
				.address-input::placeholder {
					color: var(--color-text-muted);
					opacity: 0.6;
				}
				.fetch-btn {
					padding: 10px 16px;
					background: var(--color-bg-elevated);
					border: 1px solid var(--color-border);
					border-radius: 6px;
					color: var(--color-text);
					font-size: 14px;
					cursor: pointer;
					white-space: nowrap;
				}
				.fetch-btn:hover:not(:disabled) {
					background: var(--color-bg-panel);
				}
				.fetch-btn:disabled {
					opacity: 0.5;
					cursor: not-allowed;
				}
				.error-msg {
					font-size: 13px;
					color: var(--color-error);
				}
				.status-row {
					display: flex;
					align-items: center;
					gap: 8px;
				}
				.status-badge {
					font-size: 12px;
					padding: 2px 8px;
					border-radius: 4px;
				}
				.status-badge.verified {
					background: color-mix(in srgb, var(--color-success) 20%, transparent);
					color: var(--color-success);
				}
				.status-badge.unverified {
					background: color-mix(in srgb, var(--color-warning) 20%, transparent);
					color: var(--color-warning);
				}
				.contract-name {
					font-size: 13px;
					color: var(--color-text);
				}
			`}</style>
		</div>
	);
}
