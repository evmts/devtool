import { Show } from 'solid-js';
import { Tooltip } from './Tooltip';
import { CopyButton } from './CopyButton';

export interface TruncatedTextProps {
  /** Full text value */
  text: string;
  /** Characters to keep from start (default: 6) */
  startChars?: number;
  /** Characters to keep from end (default: 4) */
  endChars?: number;
  /** Minimum length before truncating */
  minLength?: number;
  /** Show copy button */
  copyable?: boolean;
  /** Additional CSS class */
  class?: string;
  /** data-testid for testing */
  'data-testid'?: string;
}

/**
 * Truncates long text (like addresses/hashes) with ellipsis.
 * Shows full text on hover via tooltip.
 */
export function TruncatedText(props: TruncatedTextProps) {
  const startChars = () => props.startChars ?? 6;
  const endChars = () => props.endChars ?? 4;
  const minLength = () => props.minLength ?? (startChars() + endChars() + 3);

  const shouldTruncate = () => props.text.length > minLength();

  const displayText = () =>
    shouldTruncate()
      ? `${props.text.slice(0, startChars())}...${props.text.slice(-endChars())}`
      : props.text;

  return (
    <span
      class={`truncated-text ${props.class ?? ''}`}
      data-testid={props['data-testid'] ?? 'truncated-text'}
    >
      <Show when={shouldTruncate()} fallback={
        <span class="truncated-text__value">{props.text}</span>
      }>
        <Tooltip content={props.text} position="top">
          <span class="truncated-text__value truncated-text__value--truncated">
            {displayText()}
          </span>
        </Tooltip>
      </Show>
      <Show when={props.copyable}>
        <CopyButton
          value={props.text}
          variant="icon-only"
          class="truncated-text__copy"
        />
      </Show>

      <style>{`
        .truncated-text {
          display: inline-flex;
          align-items: center;
          gap: var(--space-1);
        }

        .truncated-text__value {
          font-family: var(--font-mono);
        }

        .truncated-text__value--truncated {
          cursor: help;
        }

        .truncated-text__copy {
          opacity: 0;
          transition: opacity var(--transition-fast);
        }

        .truncated-text:hover .truncated-text__copy {
          opacity: 1;
        }
      `}</style>
    </span>
  );
}
