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
        return '✓' // checkmark
      case 'failed':
        return '✗' // X
      case 'pending':
        return '•' // bullet
      case 'skipped':
        return '—' // dash
    }
  }

  return (
    <div class="data-section">
      <div class="d-flex justify-content-between align-items-center" style={{'margin-bottom': '16px'}}>
        <h3 class="data-section-title" style={{'margin-bottom': 0}}>Lifecycle</h3>
        <Show when={props.bundlerTxHash}>
          <a href={`/app/tx/${props.bundlerTxHash}/debug`} class="link">
            Debug Transaction
          </a>
        </Show>
      </div>

      <Show
        when={!props.isLoading}
        fallback={<div class="text-center text-muted" style={{'padding': '40px 20px'}}>Loading lifecycle...</div>}
      >
        <div class="d-flex" style={{'flex-direction': 'column'}}>
          <For each={props.steps}>
            {(step, index) => (
              <div class={`lifecycle-step step-${step.status}`}>
                <div class="lifecycle-connector">
                  <Show when={index() > 0}>
                    <div class="lifecycle-connector-line" />
                  </Show>
                  <div class="lifecycle-step-icon">{getStepIcon(step.status)}</div>
                  <Show when={index() < props.steps.length - 1}>
                    <div class="lifecycle-connector-line" />
                  </Show>
                </div>

                <div class="lifecycle-step-content">
                  <div class="lifecycle-step-name">{step.name}</div>
                  <Show when={step.gasUsed}>
                    <div class="lifecycle-step-gas">Gas: {step.gasUsed!.toString()}</div>
                  </Show>
                  <Show when={step.error}>
                    <div class="lifecycle-step-error">{step.error}</div>
                  </Show>
                </div>
              </div>
            )}
          </For>
        </div>
      </Show>
    </div>
  )
}
