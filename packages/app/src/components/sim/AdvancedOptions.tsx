import { createSignal, Show } from 'solid-js';
import type { Address } from 'viem';

export interface AdvancedOptionsProps {
  /** Sender address override */
  from?: Address;
  /** Callback when sender changes */
  onFromChange?: (from: Address | undefined) => void;
  /** Additional CSS class */
  class?: string;
}

/**
 * Collapsible advanced options accordion for simulation.
 */
export function AdvancedOptions(props: AdvancedOptionsProps) {
  const [expanded, setExpanded] = createSignal(false);
  const [localFrom, setLocalFrom] = createSignal(props.from ?? '');

  const handleFromChange = (e: Event) => {
    const value = (e.target as HTMLInputElement).value;
    setLocalFrom(value);
    if (/^0x[a-fA-F0-9]{40}$/.test(value)) {
      props.onFromChange?.(value as Address);
    } else if (value === '') {
      props.onFromChange?.(undefined);
    }
  };

  return (
    <div class={`advanced-options ${props.class ?? ''}`} data-testid="advanced-options">
      <button
        type="button"
        class="advanced-options__toggle"
        onClick={() => setExpanded(!expanded())}
        aria-expanded={expanded()}
        aria-controls="advanced-options-content"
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
          class={`advanced-options__chevron ${expanded() ? 'expanded' : ''}`}
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
        <span>Advanced Options</span>
      </button>

      <Show when={expanded()}>
        <div id="advanced-options-content" class="advanced-options__content">
          <div class="advanced-options__field">
            <label class="advanced-options__label" for="sim-from">
              Sender Address Override
            </label>
            <input
              id="sim-from"
              type="text"
              class="advanced-options__input"
              placeholder="0x..."
              value={localFrom()}
              onInput={handleFromChange}
              spellcheck={false}
              data-testid="advanced-options-from"
            />
            <span class="advanced-options__hint">
              Override the transaction sender (from) address
            </span>
          </div>
        </div>
      </Show>

      <style>{`
        .advanced-options {
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          overflow: hidden;
        }

        .advanced-options__toggle {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          width: 100%;
          padding: var(--space-3) var(--space-4);
          background: var(--color-surface);
          border: none;
          color: var(--color-text-secondary);
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all var(--transition-fast);
        }

        .advanced-options__toggle:hover {
          background: var(--color-surface-elevated);
          color: var(--color-text-primary);
        }

        .advanced-options__chevron {
          transition: transform var(--transition-fast);
        }

        .advanced-options__chevron.expanded {
          transform: rotate(90deg);
        }

        .advanced-options__content {
          padding: var(--space-4);
          border-top: 1px solid var(--color-border);
          background: var(--color-background);
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }

        .advanced-options__field {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }

        .advanced-options__label {
          font-size: 13px;
          font-weight: 500;
          color: var(--color-text-secondary);
        }

        .advanced-options__input {
          padding: var(--space-2) var(--space-3);
          background: var(--color-surface);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          font-family: var(--font-mono);
          font-size: 13px;
          color: var(--color-text-primary);
          transition: border-color var(--transition-fast);
        }

        .advanced-options__input:focus {
          outline: none;
          border-color: var(--color-accent);
        }

        .advanced-options__input::placeholder {
          color: var(--color-text-muted);
          opacity: 0.6;
        }

        .advanced-options__hint {
          font-size: 12px;
          color: var(--color-text-muted);
        }
      `}</style>
    </div>
  );
}
