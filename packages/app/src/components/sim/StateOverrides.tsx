import { createSignal, createMemo, Show, untrack } from "solid-js";
import type { StateOverrides as StateOverridesType, Address, Hex } from "@devtool/shared";

export type StateOverridesProps = {
	value: StateOverridesType | undefined;
	onChange: (overrides: StateOverridesType | undefined) => void;
};

export default function StateOverrides(props: StateOverridesProps) {
	const [expanded, setExpanded] = createSignal(false);
	const [jsonInput, setJsonInput] = createSignal(
		props.value ? formatOverrides(props.value) : ""
	);
	const [error, setError] = createSignal<string | undefined>();
	// Track last props.value to detect external changes
	let lastPropsValue: StateOverridesType | undefined = props.value;

	// Format props.value reactively
	const propsFormatted = createMemo(() =>
		props.value ? formatOverrides(props.value) : ""
	);

	// Check if props changed externally and sync if needed
	function syncFromProps() {
		const newFormatted = propsFormatted();
		const currentValue = untrack(() => jsonInput());

		// Only sync if props actually changed (not from our own onChange)
		if (props.value !== lastPropsValue) {
			lastPropsValue = props.value;
			// If current input is empty or props have new data, update
			if (!currentValue.trim() || newFormatted) {
				setJsonInput(newFormatted);
				setError(undefined);
			}
		}
	}

	// Call sync check when propsFormatted changes
	propsFormatted(); // Subscribe
	syncFromProps();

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
			setError(err instanceof Error ? err.message : "Invalid JSON");
		}
	}

	function insertTemplate() {
		const template = JSON.stringify(
			{
				"0x0000000000000000000000000000000000000000": {
					balance: "0x1000000000000000000",
					nonce: "0x1",
					code: "0x",
					stateDiff: {
						"0x0000000000000000000000000000000000000000000000000000000000000000":
							"0x0000000000000000000000000000000000000000000000000000000000000001",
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
		<div class="state-overrides">
			<button
				type="button"
				class="toggle-btn"
				onClick={() => setExpanded(!expanded())}
			>
				<svg
					width="16"
					height="16"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					style={{
						transform: expanded() ? "rotate(90deg)" : "rotate(0deg)",
						transition: "transform 0.2s ease",
					}}
				>
					<path d="M9 18l6-6-6-6" />
				</svg>
				State Overrides
				<Show when={props.value}>
					<span class="badge">Active</span>
				</Show>
			</button>

			<Show when={expanded()}>
				<div class="editor-container">
					<div class="toolbar">
						<button type="button" onClick={insertTemplate} class="toolbar-btn">
							Insert Template
						</button>
						<button type="button" onClick={formatJson} class="toolbar-btn">
							Format JSON
						</button>
					</div>

					<textarea
						value={jsonInput()}
						onInput={(e) => handleInputChange(e.target.value)}
						placeholder='{"0xAddress": {"balance": "0x...", "nonce": "0x...", "code": "0x...", "stateDiff": {...}}}'
						class="json-editor"
						spellcheck={false}
						rows={10}
					/>

					<Show when={error()}>
						<div class="error-msg">{error()}</div>
					</Show>

					<div class="help-text">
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

			<style>{`
				.state-overrides {
					display: flex;
					flex-direction: column;
					gap: 12px;
				}
				.toggle-btn {
					display: flex;
					align-items: center;
					gap: 8px;
					padding: 10px 12px;
					background: var(--color-bg-panel);
					border: 1px solid var(--color-border);
					border-radius: 6px;
					color: var(--color-text);
					font-size: 14px;
					cursor: pointer;
					text-align: left;
				}
				.toggle-btn:hover {
					background: var(--color-bg-elevated);
				}
				.badge {
					margin-left: auto;
					padding: 2px 8px;
					background: color-mix(in srgb, var(--color-primary) 20%, transparent);
					color: var(--color-primary);
					border-radius: 4px;
					font-size: 12px;
				}
				.editor-container {
					display: flex;
					flex-direction: column;
					gap: 8px;
					padding: 12px;
					background: var(--color-bg-elevated);
					border: 1px solid var(--color-border);
					border-radius: 6px;
				}
				.toolbar {
					display: flex;
					gap: 8px;
				}
				.toolbar-btn {
					padding: 6px 12px;
					background: var(--color-bg-panel);
					border: 1px solid var(--color-border);
					border-radius: 4px;
					color: var(--color-text-muted);
					font-size: 12px;
					cursor: pointer;
				}
				.toolbar-btn:hover {
					background: var(--color-bg);
				}
				.json-editor {
					padding: 12px;
					background: var(--color-bg);
					border: 1px solid var(--color-border);
					border-radius: 6px;
					color: var(--color-text);
					font-family: var(--font-mono);
					font-size: 13px;
					resize: vertical;
					min-height: 150px;
				}
				.json-editor:focus {
					outline: none;
					border-color: var(--color-primary);
				}
				.json-editor::placeholder {
					color: var(--color-text-muted);
					opacity: 0.5;
				}
				.error-msg {
					font-size: 13px;
					color: var(--color-error);
				}
				.help-text {
					font-size: 12px;
					color: var(--color-text-muted);
					line-height: 1.5;
				}
				.help-text p {
					margin-bottom: 6px;
				}
				.help-text ul {
					margin: 0;
					padding-left: 20px;
				}
				.help-text li {
					margin-bottom: 2px;
				}
				.help-text code {
					background: var(--color-bg-panel);
					padding: 1px 4px;
					border-radius: 3px;
					font-size: 11px;
				}
			`}</style>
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
	if (typeof parsed !== "object" || parsed === null) {
		throw new Error("Must be an object");
	}

	const result: Record<Address, {
		balance?: bigint;
		nonce?: bigint;
		code?: Hex;
		state?: Record<Hex, Hex>;
		stateDiff?: Record<Hex, Hex>;
	}> = {};

	for (const [address, override] of Object.entries(parsed)) {
		// Validate address
		if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
			throw new Error(`Invalid address: ${address}`);
		}

		if (typeof override !== "object" || override === null) {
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
			if (typeof o.balance !== "string" || !o.balance.startsWith("0x")) {
				throw new Error(`Invalid balance for ${address}`);
			}
			entry.balance = BigInt(o.balance);
		}

		if (o.nonce !== undefined) {
			if (typeof o.nonce !== "string" || !o.nonce.startsWith("0x")) {
				throw new Error(`Invalid nonce for ${address}`);
			}
			entry.nonce = BigInt(o.nonce);
		}

		if (o.code !== undefined) {
			if (typeof o.code !== "string" || !/^0x[a-fA-F0-9]*$/.test(o.code)) {
				throw new Error(`Invalid code for ${address}`);
			}
			// Validate even length for bytecode
			if ((o.code.length - 2) % 2 !== 0) {
				throw new Error(`Code must have even hex length for ${address}`);
			}
			entry.code = o.code as Hex;
		}

		if (o.state !== undefined) {
			entry.state = validateStorageMap(o.state, address, "state");
		}

		if (o.stateDiff !== undefined) {
			entry.stateDiff = validateStorageMap(o.stateDiff, address, "stateDiff");
		}

		result[address as Address] = entry;
	}

	return result as StateOverridesType;
}

function validateStorageMap(
	value: unknown,
	address: string,
	field: string
): Record<Hex, Hex> {
	if (typeof value !== "object" || value === null) {
		throw new Error(`Invalid ${field} for ${address}`);
	}

	const result: Record<Hex, Hex> = {};

	for (const [slot, val] of Object.entries(value)) {
		if (!/^0x[a-fA-F0-9]{64}$/.test(slot)) {
			throw new Error(`Invalid slot key in ${field} for ${address}: ${slot}`);
		}
		if (typeof val !== "string" || !/^0x[a-fA-F0-9]{64}$/.test(val)) {
			throw new Error(`Invalid slot value in ${field} for ${address}`);
		}
		result[slot as Hex] = val as Hex;
	}

	return result;
}
