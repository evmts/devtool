import { Show } from 'solid-js';

export interface StatusBannerProps {
	/** Simulation result status */
	status: 'success' | 'reverted';
	/** Gas used by the simulation */
	gasUsed: bigint;
	/** Gas limit */
	gasLimit: bigint;
	/** Revert reason if status is reverted */
	revertReason?: string;
	/** Additional CSS class */
	class?: string;
}

/**
 * Status banner showing simulation success/failure with gas metrics.
 */
export function StatusBanner(props: StatusBannerProps) {
	const gasPercentage = () => {
		const pct = Number((props.gasUsed * 100n) / props.gasLimit);
		return Math.min(pct, 100);
	};

	const formatGas = (gas: bigint) => {
		return gas.toLocaleString();
	};

	return (
		<div
			class={`status-banner status-banner--${props.status} ${props.class ?? ''}`}
			data-testid="status-banner"
		>
			<div class="status-banner__icon">
				<Show
					when={props.status === 'success'}
					fallback={
						<svg
							width="20"
							height="20"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-labelledby="status-reverted-icon"
						>
							<title id="status-reverted-icon">Reverted</title>
							<circle cx="12" cy="12" r="10" />
							<line x1="15" y1="9" x2="9" y2="15" />
							<line x1="9" y1="9" x2="15" y2="15" />
						</svg>
					}
				>
					<svg
						width="20"
						height="20"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-labelledby="status-success-icon"
					>
						<title id="status-success-icon">Success</title>
						<circle cx="12" cy="12" r="10" />
						<polyline points="16 10 11 15 8 12" />
					</svg>
				</Show>
			</div>

			<div class="status-banner__content">
				<span class="status-banner__title">
					Simulation: {props.status === 'success' ? 'Success' : 'Reverted'}
				</span>
				<Show when={props.revertReason}>
					<span class="status-banner__reason">{props.revertReason}</span>
				</Show>
			</div>

			<div class="status-banner__gas">
				<span class="status-banner__gas-label">Gas</span>
				<span class="status-banner__gas-value">
					{formatGas(props.gasUsed)} / {formatGas(props.gasLimit)}
				</span>
				<div class="status-banner__gas-bar">
					<div class="status-banner__gas-fill" style={{ width: `${gasPercentage()}%` }} />
				</div>
			</div>

			<style>{`
        .status-banner {
          display: flex;
          align-items: center;
          gap: var(--space-4);
          padding: var(--space-4) var(--space-5);
          border-radius: var(--radius-lg);
          background: var(--color-surface);
          border: 1px solid var(--color-border);
        }

        .status-banner--success {
          border-color: oklch(0.72 0.19 145 / 0.3);
          background: oklch(0.72 0.19 145 / 0.08);
        }

        .status-banner--reverted {
          border-color: oklch(0.65 0.20 25 / 0.3);
          background: oklch(0.65 0.20 25 / 0.08);
        }

        .status-banner__icon {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .status-banner--success .status-banner__icon {
          color: var(--color-success);
        }

        .status-banner--reverted .status-banner__icon {
          color: var(--color-error);
        }

        .status-banner__content {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }

        .status-banner__title {
          font-size: 14px;
          font-weight: 600;
          color: var(--color-text-primary);
        }

        .status-banner__reason {
          font-size: 12px;
          font-family: var(--font-mono);
          color: var(--color-error);
        }

        .status-banner__gas {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: var(--space-1);
          min-width: 140px;
        }

        .status-banner__gas-label {
          font-size: 11px;
          color: var(--color-text-muted);
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .status-banner__gas-value {
          font-size: 13px;
          font-family: var(--font-mono);
          color: var(--color-text-secondary);
        }

        .status-banner__gas-bar {
          width: 100%;
          height: 4px;
          background: var(--color-border);
          border-radius: var(--radius-full);
          overflow: hidden;
        }

        .status-banner__gas-fill {
          height: 100%;
          background: var(--color-accent);
          border-radius: var(--radius-full);
          transition: width var(--transition-base);
        }

        @media (max-width: 640px) {
          .status-banner {
            flex-wrap: wrap;
          }

          .status-banner__gas {
            width: 100%;
            align-items: flex-start;
            margin-top: var(--space-2);
          }
        }
      `}</style>
		</div>
	);
}
