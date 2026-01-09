import { For, Show } from 'solid-js';
import { WarningCallout, type WarningSeverity } from './WarningCallout';
import { EmptyState } from '../ui/EmptyState';

export interface Warning {
  /** Severity level */
  severity: WarningSeverity;
  /** Warning title */
  title: string;
  /** Warning description */
  description?: string;
}

export interface WarningsListProps {
  /** List of warnings */
  warnings: Warning[];
  /** Additional CSS class */
  class?: string;
}

/**
 * List of warning callouts for simulation results.
 */
export function WarningsList(props: WarningsListProps) {
  return (
    <div class={`warnings-list ${props.class ?? ''}`} data-testid="warnings-list">
      <Show
        when={props.warnings.length > 0}
        fallback={
          <EmptyState
            title="No warnings"
            description="This transaction looks safe"
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            }
          />
        }
      >
        <div class="warnings-list__items">
          <For each={props.warnings}>
            {(warning) => (
              <WarningCallout
                severity={warning.severity}
                title={warning.title}
                description={warning.description}
              />
            )}
          </For>
        </div>
      </Show>

      <style>{`
        .warnings-list {
          display: flex;
          flex-direction: column;
        }

        .warnings-list__items {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
      `}</style>
    </div>
  );
}
