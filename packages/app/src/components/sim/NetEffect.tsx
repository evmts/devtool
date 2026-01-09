import { For, Show } from 'solid-js';
import { TokenBadge } from './TokenBadge';
import { EmptyState } from '../ui/EmptyState';

export interface Transfer {
  /** Token address */
  token: string;
  /** Token symbol */
  symbol: string;
  /** Formatted amount */
  amount: string;
  /** Transfer direction */
  direction: 'in' | 'out';
}

export interface NetEffectProps {
  /** List of token transfers */
  transfers: Transfer[];
  /** Additional CSS class */
  class?: string;
}

/**
 * Net effect display showing token transfers.
 */
export function NetEffect(props: NetEffectProps) {
  return (
    <div class={`net-effect ${props.class ?? ''}`} data-testid="net-effect">
      <Show
        when={props.transfers.length > 0}
        fallback={
          <EmptyState
            title="No token transfers"
            description="This transaction doesn't transfer any tokens"
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            }
          />
        }
      >
        <div class="net-effect__list">
          <For each={props.transfers}>
            {(transfer) => (
              <div class="net-effect__item">
                <TokenBadge
                  symbol={transfer.symbol}
                  amount={transfer.amount}
                  direction={transfer.direction}
                />
              </div>
            )}
          </For>
        </div>
      </Show>

      <style>{`
        .net-effect {
          display: flex;
          flex-direction: column;
        }

        .net-effect__list {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }

        .net-effect__item {
          display: flex;
          align-items: center;
        }
      `}</style>
    </div>
  );
}
