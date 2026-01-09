export type WarningSeverity = 'error' | 'warning' | 'info';

export interface WarningCalloutProps {
	/** Severity level */
	severity: WarningSeverity;
	/** Warning title */
	title: string;
	/** Warning description */
	description?: string;
	/** Additional CSS class */
	class?: string;
}

/**
 * Warning callout with severity-based styling.
 */
export function WarningCallout(props: WarningCalloutProps) {
	const icon = () => {
		switch (props.severity) {
			case 'error':
				return (
					<svg
						aria-hidden="true"
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<circle cx="12" cy="12" r="10" />
						<line x1="15" y1="9" x2="9" y2="15" />
						<line x1="9" y1="9" x2="15" y2="15" />
					</svg>
				);
			case 'warning':
				return (
					<svg
						aria-hidden="true"
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
						<line x1="12" y1="9" x2="12" y2="13" />
						<line x1="12" y1="17" x2="12.01" y2="17" />
					</svg>
				);
			case 'info':
				return (
					<svg
						aria-hidden="true"
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<circle cx="12" cy="12" r="10" />
						<line x1="12" y1="16" x2="12" y2="12" />
						<line x1="12" y1="8" x2="12.01" y2="8" />
					</svg>
				);
		}
	};

	return (
		<div
			class={`warning-callout warning-callout--${props.severity} ${props.class ?? ''}`}
			data-testid="warning-callout"
		>
			<div class="warning-callout__icon">{icon()}</div>
			<div class="warning-callout__content">
				<span class="warning-callout__title">{props.title}</span>
				{props.description && <span class="warning-callout__description">{props.description}</span>}
			</div>

			<style>{`
        .warning-callout {
          display: flex;
          align-items: flex-start;
          gap: var(--space-3);
          padding: var(--space-3);
          border-radius: var(--radius-md);
          border: 1px solid var(--color-border);
        }

        .warning-callout--error {
          background: oklch(0.65 0.20 25 / 0.08);
          border-color: oklch(0.65 0.20 25 / 0.3);
        }

        .warning-callout--warning {
          background: oklch(0.80 0.18 85 / 0.08);
          border-color: oklch(0.80 0.18 85 / 0.3);
        }

        .warning-callout--info {
          background: oklch(0.70 0.18 220 / 0.08);
          border-color: oklch(0.70 0.18 220 / 0.3);
        }

        .warning-callout__icon {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .warning-callout--error .warning-callout__icon {
          color: var(--color-error);
        }

        .warning-callout--warning .warning-callout__icon {
          color: var(--color-warning);
        }

        .warning-callout--info .warning-callout__icon {
          color: var(--color-accent);
        }

        .warning-callout__content {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }

        .warning-callout__title {
          font-size: 13px;
          font-weight: 500;
          color: var(--color-text-primary);
        }

        .warning-callout__description {
          font-size: 12px;
          color: var(--color-text-muted);
          line-height: 1.4;
        }
      `}</style>
		</div>
	);
}
