import { Show, createSignal, createEffect, onCleanup } from 'solid-js';

export interface LiveRegionProps {
  /** Message to announce */
  message: string | undefined;
  /** How assertive the announcement should be */
  politeness?: 'polite' | 'assertive';
  /** Duration before clearing the message (ms) */
  clearAfter?: number;
}

/**
 * Screen reader announcement region.
 * Messages are announced when they change.
 */
export function LiveRegion(props: LiveRegionProps) {
  const [currentMessage, setCurrentMessage] = createSignal<string | undefined>();
  let timeoutId: number | undefined;

  const politeness = () => props.politeness ?? 'polite';
  const clearAfter = () => props.clearAfter ?? 5000;

  createEffect(() => {
    const msg = props.message;
    if (msg) {
      setCurrentMessage(msg);

      // Clear after timeout
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        setCurrentMessage(undefined);
      }, clearAfter());
    }
  });

  onCleanup(() => {
    if (timeoutId) clearTimeout(timeoutId);
  });

  return (
    <div
      role="status"
      aria-live={politeness()}
      aria-atomic="true"
      class="sr-only"
      data-testid="live-region"
    >
      <Show when={currentMessage()}>
        {currentMessage()}
      </Show>

      <style>{`
        .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }
      `}</style>
    </div>
  );
}
