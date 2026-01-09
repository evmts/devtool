import type { JSX } from 'solid-js';
import { createSignal, Show, onCleanup } from 'solid-js';

export interface TooltipProps {
  /** Tooltip content */
  content: string;
  /** Element that triggers the tooltip */
  children: JSX.Element;
  /** Position of tooltip */
  position?: 'top' | 'bottom' | 'left' | 'right';
  /** Delay before showing (ms) */
  delay?: number;
  /** Additional CSS class */
  class?: string;
}

/**
 * Tooltip component that appears on hover.
 */
export function Tooltip(props: TooltipProps) {
  const [visible, setVisible] = createSignal(false);
  let timeoutId: number | undefined;

  const position = () => props.position ?? 'top';
  const delay = () => props.delay ?? 200;

  // Clean up timeout on unmount
  onCleanup(() => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  });

  const handleMouseEnter = () => {
    timeoutId = window.setTimeout(() => setVisible(true), delay());
  };

  const handleMouseLeave = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    setVisible(false);
  };

  return (
    <span
      class={`tooltip-wrapper ${props.class ?? ''}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      data-testid="tooltip-wrapper"
    >
      {props.children}
      <Show when={visible()}>
        <span
          class={`tooltip tooltip--${position()}`}
          role="tooltip"
          data-testid="tooltip"
        >
          {props.content}
        </span>
      </Show>

      <style>{`
        .tooltip-wrapper {
          position: relative;
          display: inline-flex;
        }

        .tooltip {
          position: absolute;
          z-index: 1000;
          padding: var(--space-2) var(--space-3);
          background: var(--color-surface-elevated);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          font-size: 12px;
          font-family: var(--font-mono);
          color: var(--color-text-primary);
          white-space: nowrap;
          pointer-events: none;
          box-shadow: var(--shadow-md);
          animation: tooltip-fade-in var(--transition-fast);
        }

        @keyframes tooltip-fade-in {
          from {
            opacity: 0;
            transform: translateY(4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .tooltip--top {
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%);
          margin-bottom: var(--space-2);
        }

        .tooltip--bottom {
          top: 100%;
          left: 50%;
          transform: translateX(-50%);
          margin-top: var(--space-2);
        }

        .tooltip--left {
          right: 100%;
          top: 50%;
          transform: translateY(-50%);
          margin-right: var(--space-2);
        }

        .tooltip--right {
          left: 100%;
          top: 50%;
          transform: translateY(-50%);
          margin-left: var(--space-2);
        }
      `}</style>
    </span>
  );
}
