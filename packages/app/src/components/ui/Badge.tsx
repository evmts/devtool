import type { JSX } from 'solid-js';
import { Show } from 'solid-js';

export interface BadgeProps {
  /** Badge color variant */
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
  /** Badge size */
  size?: 'sm' | 'md' | 'lg';
  /** Optional icon (rendered before children) */
  icon?: JSX.Element;
  /** Badge content */
  children: JSX.Element;
  /** Additional CSS class */
  class?: string;
}

/**
 * Status badge component with semantic color variants.
 */
export function Badge(props: BadgeProps) {
  const variant = () => props.variant ?? 'default';
  const size = () => props.size ?? 'md';

  return (
    <span
      class={`badge badge--${variant()} badge--${size()} ${props.class ?? ''}`}
      data-testid="badge"
    >
      <Show when={props.icon}>
        <span class="badge__icon">{props.icon}</span>
      </Show>
      <span class="badge__content">{props.children}</span>

      <style>{`
        .badge {
          display: inline-flex;
          align-items: center;
          gap: var(--space-1);
          font-weight: 500;
          border-radius: var(--radius-full);
          white-space: nowrap;
        }

        /* Sizes */
        .badge--sm {
          padding: 2px 8px;
          font-size: 11px;
        }

        .badge--md {
          padding: 4px 10px;
          font-size: 12px;
        }

        .badge--lg {
          padding: 6px 12px;
          font-size: 13px;
        }

        /* Variants */
        .badge--default {
          background: var(--color-surface-elevated);
          color: var(--color-text-secondary);
        }

        .badge--success {
          background: oklch(0.72 0.19 145 / 0.15);
          color: var(--color-success);
        }

        .badge--warning {
          background: oklch(0.80 0.18 85 / 0.15);
          color: var(--color-warning);
        }

        .badge--error {
          background: oklch(0.65 0.20 25 / 0.15);
          color: var(--color-error);
        }

        .badge--info {
          background: oklch(0.70 0.18 220 / 0.15);
          color: var(--color-accent);
        }

        .badge__icon {
          display: flex;
          align-items: center;
        }

        .badge__icon svg {
          width: 1em;
          height: 1em;
        }

        .badge__content {
          line-height: 1;
        }
      `}</style>
    </span>
  );
}
