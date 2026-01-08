/**
 * Debugger toolbar with navigation controls and settings.
 */

import { Show } from 'solid-js'
import type { DebuggerStateReturn, DebuggerMode } from '../../lib/debugger-state'

interface ToolbarProps {
  state: DebuggerStateReturn
  txHash: string
}

export default function Toolbar(props: ToolbarProps) {
  const { state, txHash } = props

  return (
    <div class="debugger-toolbar">
      <div class="toolbar-group">
        <a href={`/app/tx/${txHash}`} class="btn">
          <span class="btn-icon">←</span>
          Back to Tx
        </a>

        <div class="step-counter">
          <span>{state.currentStep() + 1}</span>
          <span class="step-separator">/</span>
          <span class="text-muted">{state.totalSteps()}</span>
        </div>
      </div>

      <div class="toolbar-group">
        <button
          type="button"
          class="btn"
          onClick={state.jumpToStart}
          disabled={state.currentStep() === 0}
          title="Jump to start (Home)"
        >
          <span class="btn-icon">⏮</span>
        </button>

        <button
          type="button"
          class="btn"
          onClick={state.stepBackward}
          disabled={state.currentStep() === 0}
          title="Step backward (k)"
        >
          <span class="btn-icon">⏪</span>
        </button>

        <button
          type="button"
          class="btn"
          onClick={state.stepForward}
          disabled={state.currentStep() >= state.totalSteps() - 1}
          title="Step forward (j)"
        >
          <span class="btn-icon">⏩</span>
        </button>

        <button
          type="button"
          class="btn"
          onClick={state.jumpToEnd}
          disabled={state.currentStep() >= state.totalSteps() - 1}
          title="Jump to end (End)"
        >
          <span class="btn-icon">⏭</span>
        </button>

        <div class="toolbar-divider" />

        <button
          type="button"
          class="btn"
          onClick={state.stepOver}
          title="Step over (o)"
        >
          <span class="btn-icon">↷</span>
          Over
        </button>

        <button
          type="button"
          class="btn"
          onClick={state.stepUp}
          title="Step up (u)"
        >
          <span class="btn-icon">↰</span>
          Up
        </button>

        <Show when={state.revertStepIndex() >= 0}>
          <button
            type="button"
            class="btn btn-revert"
            onClick={state.jumpToRevert}
            title="Jump to revert (r)"
          >
            <span class="btn-icon">⚠️</span>
            Jump to Revert
          </button>
        </Show>
      </div>

      <div class="toolbar-group">
        <div class="view-toggle">
          <button
            type="button"
            class="btn"
            classList={{ active: state.mode() === 'trace' }}
            onClick={() => state.setMode('trace')}
          >
            Trace
          </button>
          <button
            type="button"
            class="btn"
            classList={{ active: state.mode() === 'split' }}
            onClick={() => state.setMode('split')}
          >
            Split
          </button>
          <button
            type="button"
            class="btn"
            classList={{ active: state.mode() === 'source' }}
            onClick={() => state.setMode('source')}
          >
            Source
          </button>
        </div>

        <div class="toolbar-divider" />

        <label class="form-control d-flex align-items-center" style={{gap: '4px'}}>
          <input
            type="checkbox"
            checked={state.showStorage()}
            onChange={(e) => state.setShowStorage(e.currentTarget.checked)}
          />
          Storage
        </label>

        <label class="form-control d-flex align-items-center" style={{gap: '4px'}}>
          <input
            type="checkbox"
            checked={state.showMemory()}
            onChange={(e) => state.setShowMemory(e.currentTarget.checked)}
          />
          Memory
        </label>
      </div>
    </div>
  )
}
