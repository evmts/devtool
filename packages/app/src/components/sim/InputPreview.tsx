import { Show } from 'solid-js';
import type { DetectionResult } from '../../lib/normalizeInput';
import { formatEth, formatHex } from '../../lib/normalizeInput';
import { Badge } from '../ui/Badge';
import { CopyButton } from '../ui/CopyButton';

export interface InputPreviewProps {
	/** Detection result from normalizeInput */
	result: DetectionResult;
	/** Additional CSS class */
	class?: string;
}

/**
 * Preview card showing parsed input fields.
 */
export function InputPreview(props: InputPreviewProps) {
	const isReady = () => props.result.type !== 'unknown' && !props.result.error;
	const parsed = () => props.result.parsed;

	return (
		<div class={`input-preview ${props.class ?? ''}`} data-testid="input-preview">
			<div class="input-preview__header">
				<Show
					when={isReady()}
					fallback={
						<Badge variant="warning" size="sm">
							<svg
								width="12"
								height="12"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								aria-hidden="true"
							>
								<title>Warning</title>
								<circle cx="12" cy="12" r="10" />
								<line x1="12" y1="8" x2="12" y2="12" />
								<line x1="12" y1="16" x2="12.01" y2="16" />
							</svg>
							{props.result.error || 'Invalid input'}
						</Badge>
					}
				>
					<Badge variant="success" size="sm">
						<svg
							width="12"
							height="12"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							aria-hidden="true"
						>
							<title>Ready</title>
							<polyline points="20 6 9 17 4 12" />
						</svg>
						Ready: {props.result.label}
					</Badge>
				</Show>
			</div>

			<Show when={isReady()}>
				<div class="input-preview__fields">
					<Show when={parsed().hash} keyed>
						{(hash) => (
							<div class="input-preview__field">
								<span class="input-preview__label">Hash</span>
								<span class="input-preview__value">
									<code>{formatHex(hash, 20)}</code>
									<CopyButton value={hash} variant="icon-only" />
								</span>
							</div>
						)}
					</Show>

					<Show when={parsed().to} keyed>
						{(to) => (
							<div class="input-preview__field">
								<span class="input-preview__label">To</span>
								<span class="input-preview__value">
									<code>{formatHex(to, 16)}</code>
									<CopyButton value={to} variant="icon-only" />
								</span>
							</div>
						)}
					</Show>

					<Show when={parsed().from} keyed>
						{(from) => (
							<div class="input-preview__field">
								<span class="input-preview__label">From</span>
								<span class="input-preview__value">
									<code>{formatHex(from, 16)}</code>
									<CopyButton value={from} variant="icon-only" />
								</span>
							</div>
						)}
					</Show>

					<Show when={parsed().value !== undefined ? parsed().value : false} keyed>
						{(value) => (
							<div class="input-preview__field">
								<span class="input-preview__label">Value</span>
								<span class="input-preview__value">
									<code>{formatEth(value)}</code>
								</span>
							</div>
						)}
					</Show>

					<Show when={parsed().data && parsed().data !== '0x' ? parsed().data : false} keyed>
						{(data) => (
							<div class="input-preview__field">
								<span class="input-preview__label">Data</span>
								<span class="input-preview__value">
									<code>{formatHex(data, 16)}</code>
									<span class="input-preview__hint">({(data.length - 2) / 2} bytes)</span>
									<CopyButton value={data} variant="icon-only" />
								</span>
							</div>
						)}
					</Show>
				</div>
			</Show>

			<style>{`
        .input-preview {
          background: var(--color-surface);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-md);
          overflow: hidden;
        }

        .input-preview__header {
          padding: var(--space-3) var(--space-4);
          border-bottom: 1px solid var(--color-border);
          background: var(--color-surface-elevated);
        }

        .input-preview__fields {
          padding: var(--space-3) var(--space-4);
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }

        .input-preview__field {
          display: flex;
          align-items: center;
          gap: var(--space-3);
        }

        .input-preview__label {
          font-size: 12px;
          color: var(--color-text-muted);
          min-width: 50px;
        }

        .input-preview__value {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          font-family: var(--font-mono);
          font-size: 13px;
          color: var(--color-text-primary);
        }

        .input-preview__value code {
          background: var(--color-surface-elevated);
          padding: 2px 6px;
          border-radius: var(--radius-sm);
        }

        .input-preview__hint {
          font-size: 11px;
          color: var(--color-text-muted);
        }
      `}</style>
		</div>
	);
}
