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
    <div class="card" style={{padding: 0, height: '100%', 'flex': 1, 'display': 'flex', 'flex-direction': 'column'}}>
      <div class="code-tabs">
        <Show when={props.isVerified && props.sources}>
          <button
            type="button"
            class="tab-btn"
            classList={{ active: viewMode() === 'source' }}
            onClick={() => setViewMode('source')}
          >
            Source Code
          </button>
        </Show>
        <button
          type="button"
          class="tab-btn"
          classList={{ active: viewMode() === 'bytecode' }}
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
                    class="file-item"
                    classList={{ active: index() === activeFile() }}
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
            fallback={<div class="text-center text-muted" style={{padding: '40px 20px'}}>No bytecode available</div>}
          >
            <div class="bytecode-header">
              <Show when={!props.isVerified}>
                <div class="unverified-badge">
                  <span class="badge-icon">⚠️</span>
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
