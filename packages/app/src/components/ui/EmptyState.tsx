import type { JSX } from 'solid-js';
import { Show } from 'solid-js';

export interface EmptyStateProps {
  /** Icon to display */
  icon?: JSX.Element;
  /** Main title text */
  title: string;
  /** Description text */
  description?: string;
  /** Optional action button */
  action?: JSX.Element;
  /** Additional CSS class */
  class?: string;
}

/**
 * Empty state component for when there's no data to display.
 */
export function EmptyState(props: EmptyStateProps) {
  return (
    <div class={`empty-state ${props.class ?? ''}`} data-testid="empty-state">
      <Show when={props.icon}>
        <div class="empty-state__icon">{props.icon}</div>
      </Show>

      <h3 class="empty-state__title">{props.title}</h3>

      <Show when={props.description}>
        <p class="empty-state__description">{props.description}</p>
      </Show>

      <Show when={props.action}>
        <div class="empty-state__action">{props.action}</div>
      </Show>

      <style>{`
        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: var(--space-8);
          text-align: center;
        }

        .empty-state__icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 48px;
          height: 48px;
          margin-bottom: var(--space-4);
          color: var(--color-text-muted);
          opacity: 0.6;
        }

        .empty-state__icon svg {
          width: 32px;
          height: 32px;
        }

        .empty-state__title {
          font-size: 16px;
          font-weight: 600;
          color: var(--color-text-primary);
          margin: 0 0 var(--space-2);
        }

        .empty-state__description {
          font-size: 14px;
          color: var(--color-text-muted);
          margin: 0 0 var(--space-4);
          max-width: 300px;
          line-height: 1.5;
        }

        .empty-state__action {
          margin-top: var(--space-2);
        }
      `}</style>
    </div>
  );
}
