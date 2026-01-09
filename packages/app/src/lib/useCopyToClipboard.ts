import { createSignal, onCleanup } from 'solid-js';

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
  let timeoutId: number | undefined;

  // Clear timeout on cleanup
  onCleanup(() => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  });

  const copy = async (text: string): Promise<void> => {
    // Clear any existing timeout to avoid race conditions
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    try {
      // Check if clipboard API is available (requires secure context)
      if (!navigator.clipboard) {
        // Fallback for non-secure contexts
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      } else {
        await navigator.clipboard.writeText(text);
      }

      setCopied(true);
      setError(null);

      // Reset after 2 seconds
      timeoutId = window.setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to copy'));
      setCopied(false);
    }
  };

  return { copy, copied, error };
}
