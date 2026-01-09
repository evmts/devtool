import { Show } from 'solid-js';

export interface TokenBadgeProps {
  /** Token symbol */
  symbol: string;
  /** Amount (formatted string) */
  amount: string;
  /** Direction of transfer */
  direction: 'in' | 'out';
  /** Whether this is an unlimited approval */
  unlimited?: boolean;
  /** Whether this is a new spender */
  newSpender?: boolean;
  /** Additional CSS class */
  class?: string;
}

/**
 * Token badge showing amount with direction indicator.
 * Colors: green (in), red (out), amber (unlimited), blue (new spender)
 */
export function TokenBadge(props: TokenBadgeProps) {
  const variant = () => {
    if (props.unlimited) return 'unlimited';
    if (props.newSpender) return 'new-spender';
    return props.direction;
  };

  const prefix = () => {
    if (props.unlimited) return '';
    return props.direction === 'in' ? '+' : '-';
  };

  const displayAmount = () => {
    if (props.unlimited) return 'Unlimited';
    return props.amount;
  };

  return (
    <span
      class={`token-badge token-badge--${variant()} ${props.class ?? ''}`}
      data-testid="token-badge"
    >
      <span class="token-badge__amount">
        {prefix()}{displayAmount()}
      </span>
      <span class="token-badge__symbol">{props.symbol}</span>
      <Show when={props.newSpender}>
        <span class="token-badge__tag">New Spender</span>
      </Show>

      <style>{`
        .token-badge {
          display: inline-flex;
          align-items: center;
          gap: var(--space-1);
          padding: var(--space-1) var(--space-2);
          border-radius: var(--radius-md);
          font-size: 13px;
          font-weight: 500;
        }

        .token-badge--in {
          background: oklch(0.72 0.19 145 / 0.15);
          color: var(--color-success);
        }

        .token-badge--out {
          background: oklch(0.65 0.20 25 / 0.15);
          color: var(--color-error);
        }

        .token-badge--unlimited {
          background: oklch(0.80 0.18 85 / 0.15);
          color: var(--color-warning);
        }

        .token-badge--new-spender {
          background: oklch(0.70 0.18 220 / 0.15);
          color: var(--color-accent);
        }

        .token-badge__amount {
          font-family: var(--font-mono);
        }

        .token-badge__symbol {
          font-weight: 600;
        }

        .token-badge__tag {
          padding: 2px 6px;
          margin-left: var(--space-1);
          background: var(--color-surface-elevated);
          border-radius: var(--radius-sm);
          font-size: 10px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
      `}</style>
    </span>
  );
}
