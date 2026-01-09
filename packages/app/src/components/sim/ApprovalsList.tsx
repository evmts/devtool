import { For, Show } from 'solid-js';
import { TokenBadge } from './TokenBadge';
import { EmptyState } from '../ui/EmptyState';
import { CopyButton } from '../ui/CopyButton';

const MAX_UINT256 = 2n ** 256n - 1n;

export interface Approval {
  /** Token address */
  token: string;
  /** Token symbol */
  symbol: string;
  /** Spender address */
  spender: string;
  /** Approval amount (as bigint) */
  amount: bigint;
  /** Whether this spender is new (first approval) */
  isNewSpender?: boolean;
}

export interface ApprovalsListProps {
  /** List of token approvals */
  approvals: Approval[];
  /** Additional CSS class */
  class?: string;
}

/**
 * Approvals list showing token spending permissions.
 */
export function ApprovalsList(props: ApprovalsListProps) {
  const formatAmount = (amount: bigint): string => {
    if (amount === MAX_UINT256 || amount >= MAX_UINT256 - 1000n) {
      return 'Unlimited';
    }
    // Simple formatting - in production would use token decimals
    const eth = Number(amount) / 1e18;
    if (eth < 0.0001) return '<0.0001';
    return eth.toFixed(4);
  };

  const isUnlimited = (amount: bigint): boolean => {
    return amount === MAX_UINT256 || amount >= MAX_UINT256 - 1000n;
  };

  const truncateAddress = (addr: string): string => {
    if (addr.length <= 13) return addr;
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  return (
    <div class={`approvals-list ${props.class ?? ''}`} data-testid="approvals-list">
      <Show
        when={props.approvals.length > 0}
        fallback={
          <EmptyState
            title="No approvals"
            description="This transaction doesn't grant any token approvals"
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            }
          />
        }
      >
        <div class="approvals-list__items">
          <For each={props.approvals}>
            {(approval) => (
              <div class="approvals-list__item">
                <div class="approvals-list__token">
                  <TokenBadge
                    symbol={approval.symbol}
                    amount={formatAmount(approval.amount)}
                    direction="out"
                    unlimited={isUnlimited(approval.amount)}
                    newSpender={approval.isNewSpender}
                  />
                </div>
                <div class="approvals-list__spender">
                  <span class="approvals-list__label">to</span>
                  <code class="approvals-list__address">
                    {truncateAddress(approval.spender)}
                  </code>
                  <CopyButton value={approval.spender} variant="icon-only" />
                </div>
              </div>
            )}
          </For>
        </div>
      </Show>

      <style>{`
        .approvals-list {
          display: flex;
          flex-direction: column;
        }

        .approvals-list__items {
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
        }

        .approvals-list__item {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }

        .approvals-list__token {
          display: flex;
          align-items: center;
        }

        .approvals-list__spender {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding-left: var(--space-2);
        }

        .approvals-list__label {
          font-size: 12px;
          color: var(--color-text-muted);
        }

        .approvals-list__address {
          font-size: 12px;
          font-family: var(--font-mono);
          color: var(--color-text-secondary);
          background: var(--color-surface-elevated);
          padding: 2px 6px;
          border-radius: var(--radius-sm);
        }
      `}</style>
    </div>
  );
}
