import type { JSX } from 'solid-js';

export interface SummaryGridProps {
  /** Net effect section content */
  netEffect: JSX.Element;
  /** Approvals section content */
  approvals: JSX.Element;
  /** Warnings section content */
  warnings: JSX.Element;
  /** Additional CSS class */
  class?: string;
}

/**
 * 3-column summary grid for simulation results.
 * Displays Net Effect, Approvals, and Warnings sections.
 */
export function SummaryGrid(props: SummaryGridProps) {
  return (
    <div class={`summary-grid ${props.class ?? ''}`} data-testid="summary-grid">
      <div class="summary-grid__card">
        <h3 class="summary-grid__title">Net Effect</h3>
        <div class="summary-grid__content">{props.netEffect}</div>
      </div>

      <div class="summary-grid__card">
        <h3 class="summary-grid__title">Approvals</h3>
        <div class="summary-grid__content">{props.approvals}</div>
      </div>

      <div class="summary-grid__card">
        <h3 class="summary-grid__title">Warnings</h3>
        <div class="summary-grid__content">{props.warnings}</div>
      </div>

      <style>{`
        .summary-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: var(--space-4);
        }

        @media (max-width: 1024px) {
          .summary-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .summary-grid__card:last-child {
            grid-column: span 2;
          }
        }

        @media (max-width: 640px) {
          .summary-grid {
            grid-template-columns: 1fr;
          }

          .summary-grid__card:last-child {
            grid-column: span 1;
          }
        }

        .summary-grid__card {
          background: var(--color-surface);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-lg);
          overflow: hidden;
        }

        .summary-grid__title {
          padding: var(--space-3) var(--space-4);
          margin: 0;
          font-size: 13px;
          font-weight: 600;
          color: var(--color-text-secondary);
          background: var(--color-surface-elevated);
          border-bottom: 1px solid var(--color-border);
        }

        .summary-grid__content {
          padding: var(--space-4);
          min-height: 80px;
        }
      `}</style>
    </div>
  );
}
