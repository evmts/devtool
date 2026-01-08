/**
 * Contract code viewer - multi-file source viewer with file navigation.
 */

import { For, Show, createSignal } from 'solid-js'
import CodeViewer from '../CodeViewer'

interface SourceFile {
  name: string
  content: string
}

interface ContractCodeProps {
  /** Contract name */
  name?: string
  /** Source files (if verified) */
  sources?: SourceFile[]
  /** Bytecode (if not verified or for bytecode tab) */
  bytecode?: string
  /** Whether contract is verified */
  isVerified: boolean
}

export default function ContractCode(props: ContractCodeProps) {
  const [activeFile, setActiveFile] = createSignal(0)
  const [viewMode, setViewMode] = createSignal<'source' | 'bytecode'>('source')

  const currentSource = () => props.sources?.[activeFile()]

  return (
    <div class="contract-code">
      <div class="code-tabs">
        <Show when={props.isVerified && props.sources}>
          <button
            type="button"
            class={`tab ${viewMode() === 'source' ? 'active' : ''}`}
            onClick={() => setViewMode('source')}
          >
            Source Code
          </button>
        </Show>
        <button
          type="button"
          class={`tab ${viewMode() === 'bytecode' ? 'active' : ''}`}
          onClick={() => setViewMode('bytecode')}
        >
          Bytecode
        </button>
      </div>

      <Show when={viewMode() === 'source' && props.isVerified && props.sources}>
        <div class="source-layout">
          <Show when={props.sources && props.sources.length > 1}>
            <div class="file-list">
              <div class="file-list-header">Files</div>
              <For each={props.sources}>
                {(file, index) => (
                  <button
                    type="button"
                    class={`file-item ${index() === activeFile() ? 'active' : ''}`}
                    onClick={() => setActiveFile(index())}
                  >
                    {file.name}
                  </button>
                )}
              </For>
            </div>
          </Show>

          <div class="source-view">
            <Show when={currentSource()}>
              <CodeViewer
                code={currentSource()!.content}
                language="solidity"
                fileName={currentSource()!.name}
                showLineNumbers={true}
                maxHeight="calc(100vh - 300px)"
              />
            </Show>
          </div>
        </div>
      </Show>

      <Show when={viewMode() === 'bytecode' || !props.isVerified}>
        <div class="bytecode-view">
          <Show
            when={props.bytecode}
            fallback={<div class="empty-state">No bytecode available</div>}
          >
            <div class="bytecode-header">
              <Show when={!props.isVerified}>
                <div class="unverified-badge">
                  <span class="badge-icon">&#x26A0;</span>
                  Contract not verified. Showing raw bytecode.
                </div>
              </Show>
              <div class="bytecode-stats">
                <span>Size: {Math.floor((props.bytecode?.length ?? 0) / 2)} bytes</span>
              </div>
            </div>
            <CodeViewer
              code={formatBytecode(props.bytecode!)}
              language="bytecode"
              fileName="bytecode.hex"
              showLineNumbers={true}
              maxHeight="calc(100vh - 350px)"
            />
          </Show>
        </div>
      </Show>

      <style>{`
        .contract-code {
          display: flex;
          flex-direction: column;
          height: 100%;
        }

        .code-tabs {
          display: flex;
          gap: 4px;
          padding: 12px 16px;
          background: var(--color-bg-panel);
          border-bottom: 1px solid var(--color-border);
        }

        .tab {
          padding: 6px 16px;
          background: transparent;
          border: 1px solid var(--color-border);
          border-radius: 6px;
          font-size: 13px;
          color: var(--color-text-muted);
          cursor: pointer;
        }

        .tab:hover {
          border-color: var(--color-text-muted);
        }

        .tab.active {
          background: var(--color-primary);
          border-color: var(--color-primary);
          color: white;
        }

        .source-layout {
          display: flex;
          flex: 1;
          overflow: hidden;
        }

        .file-list {
          width: 200px;
          background: var(--color-bg-panel);
          border-right: 1px solid var(--color-border);
          overflow-y: auto;
        }

        .file-list-header {
          padding: 10px 12px;
          font-size: 11px;
          font-weight: 600;
          color: var(--color-text-muted);
          text-transform: uppercase;
          border-bottom: 1px solid var(--color-border);
        }

        .file-item {
          display: block;
          width: 100%;
          padding: 8px 12px;
          background: transparent;
          border: none;
          text-align: left;
          font-size: 12px;
          color: var(--color-text);
          cursor: pointer;
        }

        .file-item:hover {
          background: var(--color-bg-elevated);
        }

        .file-item.active {
          background: rgba(59, 130, 246, 0.1);
          color: var(--color-primary);
        }

        .source-view {
          flex: 1;
          padding: 16px;
          overflow: auto;
        }

        .bytecode-view {
          padding: 16px;
          flex: 1;
          overflow: auto;
        }

        .bytecode-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }

        .unverified-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 12px;
          background: rgba(245, 158, 11, 0.1);
          border-radius: 6px;
          font-size: 12px;
          color: #f59e0b;
        }

        .badge-icon {
          font-size: 14px;
        }

        .bytecode-stats {
          font-size: 12px;
          color: var(--color-text-muted);
          font-family: var(--font-mono);
        }

        .empty-state {
          padding: 40px 20px;
          text-align: center;
          color: var(--color-text-muted);
        }

        @media (max-width: 768px) {
          .file-list {
            display: none;
          }
        }
      `}</style>
    </div>
  )
}

// Format bytecode into readable lines
function formatBytecode(bytecode: string): string {
  const clean = bytecode.startsWith('0x') ? bytecode.slice(2) : bytecode
  const lines: string[] = []
  const lineLength = 64 // 32 bytes per line

  for (let i = 0; i < clean.length; i += lineLength) {
    const offset = (i / 2).toString(16).padStart(6, '0')
    const hex = clean.slice(i, i + lineLength)
    lines.push(`${offset}: ${hex}`)
  }

  return lines.join('\n')
}
