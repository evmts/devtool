import { createSignal } from 'solid-js';

export interface UseCopyToClipboardReturn {
  copy: (text: string) => Promise<void>;
  copied: () => boolean;
  error: () => Error | null;
}

/**
 * Hook for copying text to clipboard with "Copied!" feedback.
 * The `copied` signal is true for 2000ms after a successful copy.
 */
export function useCopyToClipboard(): UseCopyToClipboardReturn {
  const [copied, setCopied] = createSignal(false);
  const [error, setError] = createSignal<Error | null>(null);

  const copy = async (text: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setError(null);

      // Reset after 2 seconds
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to copy'));
      setCopied(false);
    }
  };

  return { copy, copied, error };
}
