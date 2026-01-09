import { For } from 'solid-js';

export interface ExampleChipsProps {
  /** Callback when an example is selected */
  onSelect: (value: string) => void;
  /** Additional CSS class */
  class?: string;
}

interface Example {
  label: string;
  description: string;
  value: string;
}

const EXAMPLES: Example[] = [
  {
    label: 'Swap',
    description: 'Uniswap V3 swap',
    value: JSON.stringify({
      to: '0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45',
      from: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
      value: '0x2386f26fc10000',
      data: '0x5ae401dc0000000000000000000000000000000000000000000000000000000065b0c5b500000000000000000000000000000000000000000000000000000000000000400000000000000000000000000000000000000000000000000000000000000001000000000000000000000000000000000000000000000000000000000000002000000000000000000000000000000000000000000000000000000000000000e404e45aaf000000000000000000000000c02aaa39b223fe8d0a0e5c4f27ead9083c756cc20000000000000000000000006b175474e89094c44da98b954eedeac495271d0f00000000000000000000000000000000000000000000000000000000000001f4000000000000000000000000d8da6bf26964af9d7eed9e03e53415d37aa960450000000000000000000000000000000000000000000000000de0b6b3a764000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
    }, null, 2),
  },
  {
    label: 'Approve',
    description: 'ERC20 approval',
    value: JSON.stringify({
      to: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
      from: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
      data: '0x095ea7b300000000000000000000000068b3465833fb72a70ecdf485e0e4c7bd8665fc45ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
    }, null, 2),
  },
  {
    label: 'Transfer',
    description: 'ETH transfer',
    value: JSON.stringify({
      to: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
      from: '0x0000000000000000000000000000000000000000',
      value: '0xde0b6b3a7640000',
      data: '0x',
    }, null, 2),
  },
];

/**
 * Quick-load example buttons for the simulation form.
 */
export function ExampleChips(props: ExampleChipsProps) {
  return (
    <div class={`example-chips ${props.class ?? ''}`} data-testid="example-chips">
      <span class="example-chips__label">Examples:</span>
      <div class="example-chips__list">
        <For each={EXAMPLES}>
          {(example) => (
            <button
              type="button"
              class="example-chip"
              onClick={() => props.onSelect(example.value)}
              title={example.description}
              data-testid={`example-chip-${example.label.toLowerCase()}`}
            >
              {example.label}
            </button>
          )}
        </For>
      </div>

      <style>{`
        .example-chips {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }

        .example-chips__label {
          font-size: 12px;
          color: var(--color-text-muted);
        }

        .example-chips__list {
          display: flex;
          gap: var(--space-2);
        }

        .example-chip {
          padding: var(--space-1) var(--space-3);
          background: var(--color-surface);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-full);
          font-size: 12px;
          font-weight: 500;
          color: var(--color-text-secondary);
          cursor: pointer;
          transition: all var(--transition-fast);
        }

        .example-chip:hover {
          background: var(--color-surface-elevated);
          border-color: var(--color-border-hover);
          color: var(--color-text-primary);
        }

        .example-chip:focus-visible {
          outline: 2px solid var(--color-accent);
          outline-offset: 2px;
        }
      `}</style>
    </div>
  );
}
