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
      <div class="toolbar-left">
        <a href={`/app/tx/${txHash}`} class="back-btn">
          <span class="back-icon">&larr;</span>
          Back to Tx
        </a>

        <div class="step-counter">
          <span class="step-current">{state.currentStep() + 1}</span>
          <span class="step-separator">/</span>
          <span class="step-total">{state.totalSteps()}</span>
        </div>
      </div>

      <div class="toolbar-center">
        <button
          type="button"
          class="nav-btn"
          onClick={state.jumpToStart}
          disabled={state.currentStep() === 0}
          title="Jump to start (Home)"
        >
          <span class="icon">&#x23EE;</span>
        </button>

        <button
          type="button"
          class="nav-btn"
          onClick={state.stepBackward}
          disabled={state.currentStep() === 0}
          title="Step backward (k)"
        >
          <span class="icon">&#x23F4;</span>
        </button>

        <button
          type="button"
          class="nav-btn"
          onClick={state.stepForward}
          disabled={state.currentStep() >= state.totalSteps() - 1}
          title="Step forward (j)"
        >
          <span class="icon">&#x23F5;</span>
        </button>

        <button
          type="button"
          class="nav-btn"
          onClick={state.jumpToEnd}
          disabled={state.currentStep() >= state.totalSteps() - 1}
          title="Jump to end (End)"
        >
          <span class="icon">&#x23ED;</span>
        </button>

        <div class="toolbar-divider" />

        <button
          type="button"
          class="nav-btn"
          onClick={state.stepOver}
          title="Step over (o)"
        >
          <span class="icon">&#x2935;</span>
          Over
        </button>

        <button
          type="button"
          class="nav-btn"
          onClick={state.stepUp}
          title="Step up (u)"
        >
          <span class="icon">&#x2934;</span>
          Up
        </button>

        <Show when={state.revertStepIndex() >= 0}>
          <button
            type="button"
            class="nav-btn revert-btn"
            onClick={state.jumpToRevert}
            title="Jump to revert (r)"
          >
            <span class="icon">&#x26A0;</span>
            Jump to Revert
          </button>
        </Show>
      </div>

      <div class="toolbar-right">
        <div class="view-toggle">
          <button
            type="button"
            class={`toggle-btn ${state.mode() === 'trace' ? 'active' : ''}`}
            onClick={() => state.setMode('trace')}
          >
            Trace
          </button>
          <button
            type="button"
            class={`toggle-btn ${state.mode() === 'split' ? 'active' : ''}`}
            onClick={() => state.setMode('split')}
          >
            Split
          </button>
          <button
            type="button"
            class={`toggle-btn ${state.mode() === 'source' ? 'active' : ''}`}
            onClick={() => state.setMode('source')}
          >
            Source
          </button>
        </div>

        <div class="toolbar-divider" />

        <label class="toggle-option">
          <input
            type="checkbox"
            checked={state.showStorage()}
            onChange={(e) => state.setShowStorage(e.currentTarget.checked)}
          />
          Storage
        </label>

        <label class="toggle-option">
          <input
            type="checkbox"
            checked={state.showMemory()}
            onChange={(e) => state.setShowMemory(e.currentTarget.checked)}
          />
          Memory
        </label>
      </div>

      <style>{`
        .debugger-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 16px;
          background: var(--color-bg-panel);
          border-bottom: 1px solid var(--color-border);
          gap: 16px;
          flex-wrap: wrap;
        }

        .toolbar-left,
        .toolbar-center,
        .toolbar-right {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .back-btn {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 6px 12px;
          background: transparent;
          border: 1px solid var(--color-border);
          border-radius: 4px;
          color: var(--color-text);
          text-decoration: none;
          font-size: 13px;
        }

        .back-btn:hover {
          background: var(--color-bg-elevated);
        }

        .step-counter {
          font-family: var(--font-mono);
          font-size: 13px;
          padding: 6px 12px;
          background: var(--color-bg);
          border-radius: 4px;
        }

        .step-separator {
          color: var(--color-text-muted);
          margin: 0 2px;
        }

        .nav-btn {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 6px 10px;
          background: var(--color-bg);
          border: 1px solid var(--color-border);
          border-radius: 4px;
          color: var(--color-text);
          font-size: 12px;
          cursor: pointer;
        }

        .nav-btn:hover:not(:disabled) {
          background: var(--color-bg-elevated);
        }

        .nav-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .nav-btn .icon {
          font-size: 14px;
        }

        .revert-btn {
          background: rgba(239, 68, 68, 0.1);
          border-color: rgba(239, 68, 68, 0.3);
          color: #ef4444;
        }

        .revert-btn:hover {
          background: rgba(239, 68, 68, 0.2);
        }

        .toolbar-divider {
          width: 1px;
          height: 24px;
          background: var(--color-border);
          margin: 0 4px;
        }

        .view-toggle {
          display: flex;
          background: var(--color-bg);
          border-radius: 4px;
          padding: 2px;
        }

        .toggle-btn {
          padding: 4px 10px;
          background: transparent;
          border: none;
          border-radius: 3px;
          color: var(--color-text-muted);
          font-size: 12px;
          cursor: pointer;
        }

        .toggle-btn.active {
          background: var(--color-bg-panel);
          color: var(--color-text);
        }

        .toggle-option {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 12px;
          color: var(--color-text-muted);
          cursor: pointer;
        }

        .toggle-option input {
          cursor: pointer;
        }
      `}</style>
    </div>
  )
}
