import { Show } from 'solid-js';
import { useCopyToClipboard } from '../../lib/useCopyToClipboard';

export interface CopyButtonProps {
  /** The text to copy to clipboard */
  value: string;
  /** Optional label to show next to the icon */
  label?: string;
  /** Button variant */
  variant?: 'default' | 'icon-only' | 'text';
  /** Additional CSS class */
  class?: string;
}

/**
 * Button that copies text to clipboard with "Copied!" feedback.
 */
export function CopyButton(props: CopyButtonProps) {
  const { copy, copied } = useCopyToClipboard();

  const handleClick = () => {
    copy(props.value);
  };

  const variant = () => props.variant ?? 'default';

  return (
    <button
      type="button"
      class={`copy-button copy-button--${variant()} ${props.class ?? ''}`}
      onClick={handleClick}
      aria-label={copied() ? 'Copied!' : `Copy ${props.label ?? 'to clipboard'}`}
      data-testid="copy-button"
    >
      <Show when={copied()} fallback={
        <>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
          <Show when={variant() !== 'icon-only' && props.label}>
            <span class="copy-button__label">{props.label}</span>
          </Show>
        </>
      }>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="copy-button__check"
          aria-hidden="true"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
        <Show when={variant() !== 'icon-only'}>
          <span class="copy-button__label">Copied!</span>
        </Show>
      </Show>

      <style>{`
        .copy-button {
          display: inline-flex;
          align-items: center;
          gap: var(--space-2);
          padding: var(--space-1) var(--space-2);
          background: transparent;
          border: 1px solid transparent;
          border-radius: var(--radius-sm);
          color: var(--color-text-muted);
          font-size: 13px;
          font-family: var(--font-sans);
          cursor: pointer;
          transition: all var(--transition-fast);
        }

        .copy-button:hover {
          background: var(--color-surface-elevated);
          color: var(--color-text-primary);
        }

        .copy-button:focus-visible {
          outline: 2px solid var(--color-accent);
          outline-offset: 2px;
        }

        .copy-button--icon-only {
          padding: var(--space-1);
        }

        .copy-button--text {
          padding: var(--space-2) var(--space-3);
          border: 1px solid var(--color-border);
          background: var(--color-surface);
        }

        .copy-button--text:hover {
          border-color: var(--color-border-hover);
        }

        .copy-button__label {
          font-weight: 500;
        }

        .copy-button__check {
          color: var(--color-success);
        }
      `}</style>
    </button>
  );
}
