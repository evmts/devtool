import { For, Show } from 'solid-js';

export interface Step {
  label: string;
  status: 'pending' | 'active' | 'complete';
}

export interface LoadingStepperProps {
  /** Array of steps to display */
  steps: Step[];
  /** Optional progress percentage (0-100) */
  progress?: number;
  /** Additional CSS class */
  class?: string;
}

/**
 * Multi-step loading indicator with progress bar.
 */
export function LoadingStepper(props: LoadingStepperProps) {
  return (
    <div class={`loading-stepper ${props.class ?? ''}`} data-testid="loading-stepper">
      <div class="loading-stepper__steps">
        <For each={props.steps}>
          {(step) => (
            <div class={`loading-stepper__step loading-stepper__step--${step.status}`}>
              <div class="loading-stepper__icon">
                <Show when={step.status === 'complete'}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </Show>
                <Show when={step.status === 'active'}>
                  <div class="loading-stepper__spinner" />
                </Show>
                <Show when={step.status === 'pending'}>
                  <div class="loading-stepper__circle" />
                </Show>
              </div>
              <span class="loading-stepper__label">{step.label}</span>
            </div>
          )}
        </For>
      </div>

      <Show when={props.progress !== undefined}>
        <div class="loading-stepper__progress">
          <div class="loading-stepper__progress-bar">
            <div
              class="loading-stepper__progress-fill"
              style={{ width: `${props.progress}%` }}
            />
          </div>
          <span class="loading-stepper__progress-text">{props.progress}%</span>
        </div>
      </Show>

      <style>{`
        .loading-stepper {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
          padding: var(--space-6);
          background: var(--color-surface);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-lg);
        }

        .loading-stepper__steps {
          display: flex;
          flex-direction: column;
          gap: var(--space-3);
        }

        .loading-stepper__step {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }

        .loading-stepper__icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          flex-shrink: 0;
        }

        .loading-stepper__step--complete .loading-stepper__icon {
          color: var(--color-success);
        }

        .loading-stepper__step--active .loading-stepper__icon {
          color: var(--color-accent);
        }

        .loading-stepper__step--pending .loading-stepper__icon {
          color: var(--color-text-muted);
        }

        .loading-stepper__circle {
          width: 12px;
          height: 12px;
          border: 2px solid currentColor;
          border-radius: 50%;
          opacity: 0.5;
        }

        .loading-stepper__spinner {
          width: 16px;
          height: 16px;
          border: 2px solid var(--color-border);
          border-top-color: var(--color-accent);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .loading-stepper__label {
          font-size: 14px;
          font-weight: 500;
        }

        .loading-stepper__step--complete .loading-stepper__label {
          color: var(--color-text-secondary);
        }

        .loading-stepper__step--active .loading-stepper__label {
          color: var(--color-text-primary);
        }

        .loading-stepper__step--pending .loading-stepper__label {
          color: var(--color-text-muted);
        }

        .loading-stepper__progress {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }

        .loading-stepper__progress-bar {
          flex: 1;
          height: 6px;
          background: var(--color-surface-elevated);
          border-radius: var(--radius-full);
          overflow: hidden;
        }

        .loading-stepper__progress-fill {
          height: 100%;
          background: var(--color-accent);
          border-radius: var(--radius-full);
          transition: width var(--transition-base);
        }

        .loading-stepper__progress-text {
          font-size: 13px;
          font-family: var(--font-mono);
          color: var(--color-text-secondary);
          min-width: 40px;
          text-align: right;
        }
      `}</style>
    </div>
  );
}
