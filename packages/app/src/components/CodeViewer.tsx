/**
 * Code viewer component with syntax highlighting.
 * Uses simple CSS-based highlighting for Solidity/bytecode.
 */

import { For, Show, createSignal, createMemo } from 'solid-js'

interface CodeViewerProps {
  /** Source code or bytecode to display */
  code: string
  /** Language for syntax highlighting */
  language: 'solidity' | 'bytecode' | 'json' | 'text'
  /** Line number to highlight */
  highlightLine?: number
  /** Show line numbers */
  showLineNumbers?: boolean
  /** File name to display in header */
  fileName?: string
  /** Max height before scrolling */
  maxHeight?: string
}

// Simple Solidity keyword highlighting
const SOLIDITY_KEYWORDS = [
  'pragma', 'solidity', 'import', 'contract', 'library', 'interface',
  'function', 'modifier', 'event', 'struct', 'enum', 'mapping',
  'public', 'private', 'internal', 'external', 'view', 'pure', 'payable',
  'memory', 'storage', 'calldata', 'returns', 'return', 'require', 'revert',
  'if', 'else', 'for', 'while', 'do', 'break', 'continue',
  'new', 'delete', 'true', 'false', 'this', 'super',
  'uint', 'uint8', 'uint16', 'uint32', 'uint64', 'uint128', 'uint256',
  'int', 'int8', 'int16', 'int32', 'int64', 'int128', 'int256',
  'address', 'bool', 'string', 'bytes', 'bytes32', 'bytes4',
  'constructor', 'fallback', 'receive', 'emit', 'indexed', 'anonymous',
  'constant', 'immutable', 'override', 'virtual', 'abstract', 'unchecked',
]

export default function CodeViewer(props: CodeViewerProps) {
  const [copied, setCopied] = createSignal(false)

  const lines = createMemo(() => props.code.split('\n'))

  function copyCode() {
    navigator.clipboard.writeText(props.code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // Simple syntax highlighting for Solidity
  function highlightSolidity(line: string): string {
    let result = escapeHtml(line)

    // Comments
    result = result.replace(/(\/\/.*$)/gm, '<span class="token comment">$1</span>')
    result = result.replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="token comment">$1</span>')

    // Strings
    result = result.replace(/("(?:[^"\\]|\\.)*")/g, '<span class="token string">$1</span>')

    // Numbers
    result = result.replace(/\b(0x[a-fA-F0-9]+|\d+)\b/g, '<span class="token number">$1</span>')

    // Keywords
    const keywordPattern = new RegExp(`\\b(${SOLIDITY_KEYWORDS.join('|')})\\b`, 'g')
    result = result.replace(keywordPattern, '<span class="token keyword">$1</span>')

    // Function names (word before parenthesis)
    result = result.replace(/\b([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/g, '<span class="token function">$1</span>(')

    return result
  }

  // Format bytecode with address coloring
  function highlightBytecode(line: string): string {
    let result = escapeHtml(line)
    // Color opcodes (2 chars) differently from data (longer hex)
    result = result.replace(/([a-fA-F0-9]{2})/g, '<span class="token bytecode-byte">$1</span>')
    return result
  }

  // Format JSON with syntax highlighting
  function highlightJson(line: string): string {
    let result = escapeHtml(line)
    // Property names
    result = result.replace(/"([^"]+)":/g, '<span class="token json-key">"$1"</span>:')
    // String values
    result = result.replace(/: "([^"]*)"/g, ': <span class="token string">"$1"</span>')
    // Numbers
    result = result.replace(/: (\d+)/g, ': <span class="token number">$1</span>')
    // Booleans
    result = result.replace(/: (true|false)/g, ': <span class="token keyword">$1</span>')
    return result
  }

  function escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
  }

  function highlightLine(line: string): string {
    switch (props.language) {
      case 'solidity':
        return highlightSolidity(line)
      case 'bytecode':
        return highlightBytecode(line)
      case 'json':
        return highlightJson(line)
      default:
        return escapeHtml(line)
    }
  }

  return (
    <div class="code-viewer" style={{ 'max-height': props.maxHeight ?? '600px' }}>
      <Show when={props.fileName}>
        <div class="code-header">
          <span class="file-name">{props.fileName}</span>
          <button type="button" class="copy-btn" onClick={copyCode}>
            {copied() ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </Show>

      <div class="code-content">
        <Show when={props.showLineNumbers !== false}>
          <div class="line-numbers">
            <For each={lines()}>
              {(_, index) => (
                <span
                  class={`line-number ${index() + 1 === props.highlightLine ? 'highlight' : ''}`}
                >
                  {index() + 1}
                </span>
              )}
            </For>
          </div>
        </Show>

        <pre class="code-pre">
          <code class={`language-${props.language}`}>
            <For each={lines()}>
              {(line, index) => (
                <div
                  class={`code-line ${index() + 1 === props.highlightLine ? 'highlight' : ''}`}
                  innerHTML={highlightLine(line) || '&nbsp;'}
                />
              )}
            </For>
          </code>
        </pre>
      </div>
    </div>
  )
}
