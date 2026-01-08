/**
 * UserOperation lifecycle component - shows validation and execution phases.
 */

import { For, Show } from 'solid-js'
import type { Hash } from '@devtool/shared'

interface LifecycleStep {
  name: string
  status: 'success' | 'failed' | 'pending' | 'skipped'
  gasUsed?: bigint
  error?: string
}

interface UserOpLifecycleProps {
  steps: LifecycleStep[]
  bundlerTxHash?: Hash
  isLoading?: boolean
}

export default function UserOpLifecycle(props: UserOpLifecycleProps) {
  function getStepIcon(status: LifecycleStep['status']): string {
    switch (status) {
      case 'success':
        return '\u2713' // checkmark
      case 'failed':
        return '\u2717' // X
      case 'pending':
        return '\u2022' // bullet
      case 'skipped':
        return '\u2014' // dash
    }
  }

  return (
    <div class="lifecycle">
      <div class="lifecycle-header">
        <h3>Lifecycle</h3>
        <Show when={props.bundlerTxHash}>
          <a href={`/app/tx/${props.bundlerTxHash}/debug`} class="debug-link">
            Debug Transaction
          </a>
        </Show>
      </div>

      <Show
        when={!props.isLoading}
        fallback={<div class="loading">Loading lifecycle...</div>}
      >
        <div class="lifecycle-steps">
          <For each={props.steps}>
            {(step, index) => (
              <div class={`step step-${step.status}`}>
                <div class="step-connector">
                  <Show when={index() > 0}>
                    <div class="connector-line" />
                  </Show>
                  <div class="step-icon">{getStepIcon(step.status)}</div>
                  <Show when={index() < props.steps.length - 1}>
                    <div class="connector-line" />
                  </Show>
                </div>

                <div class="step-content">
                  <div class="step-name">{step.name}</div>
                  <Show when={step.gasUsed}>
                    <div class="step-gas">Gas: {step.gasUsed!.toString()}</div>
                  </Show>
                  <Show when={step.error}>
                    <div class="step-error">{step.error}</div>
                  </Show>
                </div>
              </div>
            )}
          </For>
        </div>
      </Show>

      <style>{`
        .lifecycle {
          padding: 20px 24px;
        }

        .lifecycle-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }

        .lifecycle-header h3 {
          font-size: 14px;
          font-weight: 600;
          margin: 0;
        }

        .debug-link {
          font-size: 13px;
          color: var(--color-primary);
          text-decoration: none;
        }

        .debug-link:hover {
          text-decoration: underline;
        }

        .loading {
          padding: 40px 20px;
          text-align: center;
          color: var(--color-text-muted);
        }

        .lifecycle-steps {
          display: flex;
          flex-direction: column;
        }

        .step {
          display: flex;
          align-items: flex-start;
          gap: 12px;
        }

        .step-connector {
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 24px;
        }

        .connector-line {
          width: 2px;
          height: 16px;
          background: var(--color-border);
        }

        .step-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          font-size: 12px;
          font-weight: bold;
        }

        .step-success .step-icon {
          background: rgba(16, 185, 129, 0.15);
          color: #10b981;
        }

        .step-failed .step-icon {
          background: rgba(239, 68, 68, 0.15);
          color: #ef4444;
        }

        .step-pending .step-icon {
          background: rgba(59, 130, 246, 0.15);
          color: #3b82f6;
        }

        .step-skipped .step-icon {
          background: var(--color-bg-elevated);
          color: var(--color-text-muted);
        }

        .step-content {
          flex: 1;
          padding-bottom: 16px;
        }

        .step-name {
          font-size: 13px;
          font-weight: 500;
          color: var(--color-text);
        }

        .step-gas {
          font-size: 12px;
          font-family: var(--font-mono);
          color: var(--color-text-muted);
          margin-top: 4px;
        }

        .step-error {
          font-size: 12px;
          color: #ef4444;
          margin-top: 4px;
          padding: 8px;
          background: rgba(239, 68, 68, 0.1);
          border-radius: 4px;
        }
      `}</style>
    </div>
  )
}
