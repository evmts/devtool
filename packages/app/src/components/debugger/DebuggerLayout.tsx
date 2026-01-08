/**
 * Main debugger layout - 4-panel Tenderly-like layout.
 *
 * +-------------------------------+-------------------------------+
 * | Execution Trace               | Source Code                   |
 * | (interactive list)            | (highlight current line)      |
 * +-------------------------------+-------------------------------+
 * | Call Stack                    | Step Details                  |
 * | (depth 0->N)                  | (stack, memory, storage)      |
 * +-------------------------------+-------------------------------+
 */

import { Show, onMount, onCleanup } from 'solid-js'
import type { DebuggerStateReturn } from '../../lib/debugger-state'
import Toolbar from './Toolbar'
import ExecutionTrace from './ExecutionTrace'
import SourceCode from './SourceCode'
import CallStack from './CallStack'
import StepDetails from './StepDetails'

interface DebuggerLayoutProps {
  state: DebuggerStateReturn
  txHash: string
  /** Contract source code (if verified) */
  source?: string
  /** Contract name */
  contractName?: string
}

export default function DebuggerLayout(props: DebuggerLayoutProps) {
  const { state, txHash, source, contractName } = props

  // Setup keyboard shortcuts (must be at component top level)
  const cleanupKeyboard = state.setupKeyboardShortcuts()
  onCleanup(cleanupKeyboard)

  // Load trace on mount
  onMount(() => {
    state.loadTrace()
  })

  return (
    <div class="debugger-layout">
      <Toolbar state={state} txHash={txHash} />

      <Show
        when={!state.isLoading() && !state.error()}
        fallback={
          <div class="debugger-loading">
            <Show
              when={state.isLoading()}
              fallback={
                <div class="error-state">
                  <span class="error-icon">&#x26A0;</span>
                  <span class="error-message">{state.error()}</span>
                  <button
                    type="button"
                    class="retry-btn"
                    onClick={() => state.loadTrace()}
                  >
                    Retry
                  </button>
                </div>
              }
            >
              <div class="loading-spinner" />
              <span>Loading execution trace...</span>
            </Show>
          </div>
        }
      >
        <Show when={state.mode() === 'split'}>
          <div class="panels-grid">
            <div class="panel-top-left">
              <ExecutionTrace state={state} />
            </div>
            <div class="panel-top-right">
              <SourceCode state={state} source={source} contractName={contractName} />
            </div>
            <div class="panel-bottom-left">
              <CallStack state={state} />
            </div>
            <div class="panel-bottom-right">
              <StepDetails state={state} />
            </div>
          </div>
        </Show>

        <Show when={state.mode() === 'trace'}>
          <div class="panels-full">
            <ExecutionTrace state={state} />
          </div>
        </Show>

        <Show when={state.mode() === 'source'}>
          <div class="panels-full">
            <SourceCode state={state} source={source} contractName={contractName} />
          </div>
        </Show>
      </Show>

      <style>{`
        .debugger-layout {
          display: flex;
          flex-direction: column;
          height: 100vh;
          background: var(--color-bg);
        }

        .debugger-loading {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          color: var(--color-text-muted);
        }

        .loading-spinner {
          width: 32px;
          height: 32px;
          border: 3px solid var(--color-border);
          border-top-color: var(--color-primary);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .error-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }

        .error-icon {
          font-size: 32px;
          color: #ef4444;
        }

        .error-message {
          color: var(--color-text);
        }

        .retry-btn {
          padding: 8px 16px;
          background: var(--color-primary);
          border: none;
          border-radius: 4px;
          color: white;
          font-size: 13px;
          cursor: pointer;
        }

        .retry-btn:hover {
          opacity: 0.9;
        }

        .panels-grid {
          flex: 1;
          display: grid;
          grid-template-columns: 1fr 1fr;
          grid-template-rows: 1fr 1fr;
          gap: 1px;
          background: var(--color-border);
          overflow: hidden;
        }

        .panel-top-left,
        .panel-top-right,
        .panel-bottom-left,
        .panel-bottom-right {
          overflow: hidden;
        }

        .panels-full {
          flex: 1;
          overflow: hidden;
        }

        /* Responsive: stack panels on small screens */
        @media (max-width: 1024px) {
          .panels-grid {
            grid-template-columns: 1fr;
            grid-template-rows: repeat(4, 1fr);
          }
        }
      `}</style>
    </div>
  )
}
