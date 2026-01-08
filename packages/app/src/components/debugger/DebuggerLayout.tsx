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
                  <span class="error-icon">⚠️</span>
                  <span class="error-message">{state.error()}</span>
                  <button
                    type="button"
                    class="btn primary"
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
          <div class="panel-grid">
            <div class="panel">
              <ExecutionTrace state={state} />
            </div>
            <div class="panel">
              <SourceCode state={state} source={source} contractName={contractName} />
            </div>
            <div class="panel">
              <CallStack state={state} />
            </div>
            <div class="panel">
              <StepDetails state={state} />
            </div>
          </div>
        </Show>

        <Show when={state.mode() === 'trace'}>
          <div class="panel-full">
            <ExecutionTrace state={state} />
          </div>
        </Show>

        <Show when={state.mode() === 'source'}>
          <div class="panel-full">
            <SourceCode state={state} source={source} contractName={contractName} />
          </div>
        </Show>
      </Show>
    </div>
  )
}
