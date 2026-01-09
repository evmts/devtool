import type { Abi, Address, ContractArtifact } from '@devtool/shared';
import { Show, createEffect, createSignal } from 'solid-js';
import { getValidToken } from '../../lib/auth';

export type ContractSelectorProps = {
	value: Address | undefined;
	onChange: (address: Address | undefined) => void;
	onAbiLoaded: (abi: Abi | undefined, name?: string) => void;
};

export default function ContractSelector(props: ContractSelectorProps) {
	const [input, setInput] = createSignal(props.value ?? '');
	const [loading, setLoading] = createSignal(false);
	const [error, setError] = createSignal<string | undefined>();
	const [contractName, setContractName] = createSignal<string | undefined>();
	const [verified, setVerified] = createSignal<boolean | undefined>();

	// Only sync from props when the prop actually changes externally
	// Using a previous value ref to detect external changes vs user typing
	let prevPropsValue = props.value;
	createEffect(() => {
		const nextValue = props.value ?? '';
		// Only update if props.value changed (external update), not on every render
		if (props.value !== prevPropsValue) {
			prevPropsValue = props.value;
			setInput(nextValue);
		}
	});

	async function fetchAbi(address: string) {
		if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) {
			setError('Invalid address format');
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
			const token = await getValidToken();
			const res = await fetch(`/contracts/8453/${address}`, {
				headers: token ? { Authorization: `Bearer ${token}` } : undefined,
			});
			if (!res.ok) {
				if (res.status === 404) {
					setError('Contract not found or not verified');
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
				setError('Contract not verified - ABI unavailable');
				props.onAbiLoaded(undefined);
			}
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Failed to fetch ABI');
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
		if (e.key === 'Enter') {
			e.preventDefault();
			handleBlur();
			handleFetchAbi();
		}
	}

	return (
		<div class="d-flex" style={{ 'flex-direction': 'column', gap: '8px' }}>
			<label class="form-label" for="contract-address-input">
				Contract Address
			</label>
			<div class="form-input-group">
				<input
					id="contract-address-input"
					type="text"
					value={input()}
					onInput={handleInput}
					onBlur={handleBlur}
					onKeyDown={handleKeyDown}
					placeholder="0x..."
					class="form-input"
					spellcheck={false}
				/>
				<button type="button" onClick={handleFetchAbi} disabled={loading() || !input()} class="btn">
					{loading() ? 'Loading...' : 'Fetch ABI'}
				</button>
			</div>

			<Show when={error()}>
				<div class="form-error" style={{ 'font-size': '13px', padding: '8px 12px' }}>
					{error()}
				</div>
			</Show>

			<Show when={verified() !== undefined}>
				<div class="d-flex align-items-center" style={{ gap: '8px' }}>
					<span
						class="badge"
						classList={{ 'badge-success': verified(), 'badge-warning': !verified() }}
					>
						{verified() ? 'Verified' : 'Unverified'}
					</span>
					<Show when={contractName()}>
						<span class="font-sans" style={{ 'font-size': '13px' }}>
							{contractName()}
						</span>
					</Show>
				</div>
			</Show>
		</div>
	);
}
