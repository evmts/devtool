import { CopyButton } from '../ui/CopyButton';

export interface ActionBarProps {
  /** Simulation ID for SimLink */
  simId: string;
  /** JSON result for copying */
  resultJson: string;
  /** Additional CSS class */
  class?: string;
}

/**
 * Action bar with copy/download buttons for simulation results.
 */
export function ActionBar(props: ActionBarProps) {
  const simLink = () => {
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    return `${base}/app/sim/${props.simId}`;
  };

  const handleDownload = () => {
    const blob = new Blob([props.resultJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sim-${props.simId.slice(0, 8)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div class={`action-bar ${props.class ?? ''}`} data-testid="action-bar">
      <CopyButton
        value={simLink()}
        variant="text"
        label="Copy SimLink"
      />
      <CopyButton
        value={props.resultJson}
        variant="text"
        label="Copy JSON"
      />
      <button
        type="button"
        class="action-bar__btn"
        onClick={handleDownload}
        title="Download JSON"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        <span>Download</span>
      </button>

      <style>{`
        .action-bar {
          display: flex;
          flex-wrap: wrap;
          gap: var(--space-2);
        }

        .action-bar__btn {
          display: inline-flex;
          align-items: center;
          gap: var(--space-2);
          padding: var(--space-2) var(--space-3);
          background: var(--color-surface);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          font-size: 13px;
          font-weight: 500;
          color: var(--color-text-secondary);
          cursor: pointer;
          transition: all var(--transition-fast);
        }

        .action-bar__btn:hover {
          background: var(--color-surface-elevated);
          border-color: var(--color-border-hover);
          color: var(--color-text-primary);
        }

        .action-bar__btn:focus-visible {
          outline: 2px solid var(--color-accent);
          outline-offset: 2px;
        }
      `}</style>
    </div>
  );
}
