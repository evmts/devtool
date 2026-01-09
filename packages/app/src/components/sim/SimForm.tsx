import { createSignal, createMemo, Show } from "solid-js";
import type { Address, Hex, StateOverrides as StateOverridesType } from "@devtool/shared";
import { detectInputType, type DetectionResult } from "../../lib/normalizeInput";
import { InputPreview } from "./InputPreview";
import { ExampleChips } from "./ExampleChips";
import { AdvancedOptions } from "./AdvancedOptions";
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
	// Core input state
	const [rawInput, setRawInput] = createSignal("");
	const [fromOverride, setFromOverride] = createSignal<Address | undefined>();
	const [stateOverrides, setStateOverrides] = createSignal<StateOverridesType | undefined>();

	// UI state
	const [submitting, setSubmitting] = createSignal(false);
	const [error, setError] = createSignal<string | undefined>();
	const [showStateOverrides, setShowStateOverrides] = createSignal(false);

	// Auto-detect input type
	const detection = createMemo<DetectionResult>(() => detectInputType(rawInput()));

	// Determine if form is ready to submit
	const isReady = createMemo(() => {
		const d = detection();
		return d.type !== 'unknown' && !d.error;
	});

	function handleInputChange(e: Event) {
		const value = (e.target as HTMLTextAreaElement).value;
		setRawInput(value);
		setError(undefined);
	}

	function handleExampleSelect(value: string) {
		setRawInput(value);
		setError(undefined);
	}

	async function handlePaste() {
		try {
			const text = await navigator.clipboard.readText();
			setRawInput(text);
			setError(undefined);
		} catch {
			setError("Failed to read clipboard");
		}
	}

	async function handleSubmit(e: Event) {
		e.preventDefault();

		const d = detection();
		if (d.type === 'unknown' || d.error) {
			setError(d.error || "Invalid input");
			return;
		}

		setError(undefined);
		setSubmitting(true);

		try {
			// Build simulation input from parsed data
			const parsed = d.parsed;
			const input: SimInput = {
				to: parsed.to as Address | undefined,
				from: (fromOverride() || parsed.from) as Address | undefined,
				data: parsed.data,
				value: parsed.value,
				gas: parsed.gas,
				stateOverrides: stateOverrides(),
			};

			// For tx hash, we'll need to fetch the tx first
			if (d.type === 'tx_hash' && parsed.hash) {
				input.txHash = parsed.hash;
			}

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
		setRawInput("");
		setFromOverride(undefined);
		setStateOverrides(undefined);
		setError(undefined);
	}

	return (
		<form class="sim-form" onSubmit={handleSubmit} data-testid="sim-form">
			<div class="sim-form__main">
				<div class="sim-form__input-section">
					<div class="sim-form__input-header">
						<label class="sim-form__label" for="sim-input">
							Transaction Input
						</label>
						<button
							type="button"
							class="sim-form__paste-btn"
							onClick={handlePaste}
							title="Paste from clipboard (V)"
						>
							<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
								<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
							</svg>
							<span>Paste</span>
							<kbd>V</kbd>
						</button>
					</div>

					<textarea
						id="sim-input"
						class="sim-form__textarea"
						placeholder="Paste a transaction hash, JSON params, calldata, or signed transaction..."
						value={rawInput()}
						onInput={handleInputChange}
						rows={8}
						spellcheck={false}
						data-testid="sim-input"
					/>

					<ExampleChips
						onSelect={handleExampleSelect}
						class="sim-form__examples"
					/>
				</div>

				<Show when={rawInput().trim()}>
					<InputPreview
						result={detection()}
						class="sim-form__preview"
					/>
				</Show>
			</div>

			<AdvancedOptions
				from={fromOverride()}
				onFromChange={setFromOverride}
				class="sim-form__advanced"
			/>

			<div class="sim-form__state-section">
				<button
					type="button"
					class="sim-form__toggle-btn"
					onClick={() => setShowStateOverrides(!showStateOverrides())}
				>
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						class={`sim-form__chevron ${showStateOverrides() ? 'expanded' : ''}`}
					>
						<polyline points="9 18 15 12 9 6" />
					</svg>
					<span>State Overrides</span>
				</button>

				<Show when={showStateOverrides()}>
					<StateOverrides
						value={stateOverrides()}
						onChange={setStateOverrides}
					/>
				</Show>
			</div>

			<Show when={error()}>
				<div class="sim-form__error" data-testid="sim-error">
					<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
						<circle cx="12" cy="12" r="10" />
						<line x1="12" y1="8" x2="12" y2="12" />
						<line x1="12" y1="16" x2="12.01" y2="16" />
					</svg>
					{error()}
				</div>
			</Show>

			<div class="sim-form__actions">
				<button
					type="button"
					onClick={handleReset}
					class="sim-form__btn sim-form__btn--secondary"
					disabled={submitting()}
				>
					Reset
				</button>
				<button
					type="submit"
					class="sim-form__btn sim-form__btn--primary"
					disabled={submitting() || !isReady()}
					data-testid="sim-submit"
				>
					{submitting() ? "Simulating..." : "Simulate"}
				</button>
			</div>

			<style>{`
				.sim-form {
					display: flex;
					flex-direction: column;
					gap: var(--space-5);
				}

				.sim-form__main {
					display: grid;
					gap: var(--space-4);
				}

				@media (min-width: 768px) {
					.sim-form__main {
						grid-template-columns: 1fr 1fr;
					}
				}

				.sim-form__input-section {
					display: flex;
					flex-direction: column;
					gap: var(--space-3);
				}

				.sim-form__input-header {
					display: flex;
					justify-content: space-between;
					align-items: center;
				}

				.sim-form__label {
					font-size: 14px;
					font-weight: 500;
					color: var(--color-text-primary);
				}

				.sim-form__paste-btn {
					display: flex;
					align-items: center;
					gap: var(--space-2);
					padding: var(--space-1) var(--space-2);
					background: var(--color-surface);
					border: 1px solid var(--color-border);
					border-radius: var(--radius-md);
					font-size: 12px;
					color: var(--color-text-secondary);
					cursor: pointer;
					transition: all var(--transition-fast);
				}

				.sim-form__paste-btn:hover {
					background: var(--color-surface-elevated);
					border-color: var(--color-border-hover);
					color: var(--color-text-primary);
				}

				.sim-form__paste-btn kbd {
					padding: 2px 4px;
					background: var(--color-background);
					border-radius: var(--radius-sm);
					font-family: var(--font-mono);
					font-size: 10px;
				}

				.sim-form__textarea {
					width: 100%;
					padding: var(--space-3);
					background: var(--color-surface);
					border: 1px solid var(--color-border);
					border-radius: var(--radius-md);
					font-family: var(--font-mono);
					font-size: 13px;
					color: var(--color-text-primary);
					resize: vertical;
					transition: border-color var(--transition-fast);
				}

				.sim-form__textarea:focus {
					outline: none;
					border-color: var(--color-accent);
				}

				.sim-form__textarea::placeholder {
					color: var(--color-text-muted);
					opacity: 0.7;
				}

				.sim-form__examples {
					margin-top: var(--space-1);
				}

				.sim-form__preview {
					min-height: 100%;
				}

				.sim-form__advanced {
					margin-top: var(--space-2);
				}

				.sim-form__state-section {
					display: flex;
					flex-direction: column;
					gap: var(--space-3);
				}

				.sim-form__toggle-btn {
					display: flex;
					align-items: center;
					gap: var(--space-2);
					padding: var(--space-2) 0;
					background: none;
					border: none;
					font-size: 13px;
					font-weight: 500;
					color: var(--color-text-secondary);
					cursor: pointer;
					transition: color var(--transition-fast);
				}

				.sim-form__toggle-btn:hover {
					color: var(--color-text-primary);
				}

				.sim-form__chevron {
					transition: transform var(--transition-fast);
				}

				.sim-form__chevron.expanded {
					transform: rotate(90deg);
				}

				.sim-form__error {
					display: flex;
					align-items: center;
					gap: var(--space-2);
					padding: var(--space-3) var(--space-4);
					background: oklch(0.25 0.08 25 / 0.2);
					border: 1px solid var(--color-error);
					border-radius: var(--radius-md);
					font-size: 13px;
					color: var(--color-error);
				}

				.sim-form__actions {
					display: flex;
					justify-content: flex-end;
					gap: var(--space-3);
					padding-top: var(--space-4);
					border-top: 1px solid var(--color-border);
				}

				.sim-form__btn {
					padding: var(--space-2) var(--space-5);
					border-radius: var(--radius-md);
					font-size: 14px;
					font-weight: 500;
					cursor: pointer;
					transition: all var(--transition-fast);
				}

				.sim-form__btn:disabled {
					opacity: 0.5;
					cursor: not-allowed;
				}

				.sim-form__btn--secondary {
					background: var(--color-surface);
					border: 1px solid var(--color-border);
					color: var(--color-text-secondary);
				}

				.sim-form__btn--secondary:hover:not(:disabled) {
					background: var(--color-surface-elevated);
					border-color: var(--color-border-hover);
					color: var(--color-text-primary);
				}

				.sim-form__btn--primary {
					background: var(--color-accent);
					border: 1px solid var(--color-accent);
					color: white;
				}

				.sim-form__btn--primary:hover:not(:disabled) {
					background: var(--color-accent-hover);
					border-color: var(--color-accent-hover);
				}
			`}</style>
		</form>
	);
}
