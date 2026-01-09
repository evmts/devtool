import type { Hash } from '@devtool/shared';
import { Show, createResource, createSignal } from 'solid-js';
import { buildLifecycleSteps, fetchUserOpByHash } from '../../lib/userop';
import BundlerTxLink from './BundlerTxLink';
import UserOpHeader from './UserOpHeader';
import UserOpLifecycle from './UserOpLifecycle';

interface Props {
	hash: Hash;
}

export default function UserOpPageContent(props: Props) {
	const [tab, setTab] = createSignal<'overview' | 'details' | 'trace'>('overview');
	const [userOpInfo] = createResource(() => props.hash, fetchUserOpByHash);

	const resolvedInfo = () => (userOpInfo.error ? null : userOpInfo());

	return (
		<div class="userop-page">
			<Show
				when={!userOpInfo.loading}
				fallback={
					<div class="loading-state">
						<div class="spinner" />
						<p>Loading UserOperation...</p>
					</div>
				}
			>
				<Show
					when={resolvedInfo()}
					fallback={
						<div class="error-state">
							<h1>Error: UserOperation Not found</h1>
							<p>{userOpInfo.error ? String(userOpInfo.error) : 'Not found on Base.'}</p>
							<a href="/app" class="back-link">
								Back to Explorer
							</a>
						</div>
					}
				>
					{(data) => (
						<>
							<UserOpHeader info={data()} isLoading={userOpInfo.loading} />

							<div class="tabs">
								<button
									type="button"
									class={`tab ${tab() === 'overview' ? 'active' : ''}`}
									onClick={() => setTab('overview')}
								>
									Overview
								</button>
								<button
									type="button"
									class={`tab ${tab() === 'details' ? 'active' : ''}`}
									onClick={() => setTab('details')}
								>
									UserOp Details
								</button>
								<button
									type="button"
									class={`tab ${tab() === 'trace' ? 'active' : ''}`}
									onClick={() => setTab('trace')}
								>
									Trace
								</button>
							</div>

							<div class="tab-content">
								<Show when={tab() === 'overview'}>
									<div class="overview-content">
										<div class="content-row">
											<div class="content-main">
												<UserOpLifecycle
													steps={buildLifecycleSteps(data())}
													bundlerTxHash={data().bundlerTxHash}
													isLoading={userOpInfo.loading}
												/>
											</div>
											<div class="content-sidebar">
												<BundlerTxLink txHash={data().bundlerTxHash} bundlerName="Pimlico" />

												<Show when={data().paymaster}>
													<div class="paymaster-info">
														<div class="info-title">Paymaster</div>
														<a href={`/app/address/${data().paymaster}`} class="paymaster-link">
															{data().paymaster?.slice(0, 10)}...
															{data().paymaster?.slice(-8)}
														</a>
													</div>
												</Show>
											</div>
										</div>
									</div>
								</Show>

								<Show when={tab() === 'details'}>
									<div class="details-content">
										<div class="detail-section">
											<h3>UserOperation Fields</h3>
											<div class="detail-grid">
												<div class="detail-item">
													<span class="detail-label">Sender</span>
													<a href={`/app/address/${data().sender}`} class="detail-value link">
														{data().sender}
													</a>
												</div>
												<div class="detail-item">
													<span class="detail-label">Nonce</span>
													<span class="detail-value">{data().nonce.toString()}</span>
												</div>
												<div class="detail-item">
													<span class="detail-label">EntryPoint</span>
													<a href={`/app/contract/${data().entryPoint}`} class="detail-value link">
														{data().entryPoint}
													</a>
												</div>
											</div>
										</div>

										<Show when={data().actualGasCost}>
											<div class="detail-section">
												<h3>Gas</h3>
												<div class="detail-grid">
													<div class="detail-item">
														<span class="detail-label">Validation Gas</span>
														<span class="detail-value">
															{data().validationGasUsed?.toString() ?? '-'}
														</span>
													</div>
													<div class="detail-item">
														<span class="detail-label">Execution Gas</span>
														<span class="detail-value">
															{data().executionGasUsed?.toString() ?? '-'}
														</span>
													</div>
													<div class="detail-item">
														<span class="detail-label">Actual Gas Cost</span>
														<span class="detail-value">{data().actualGasCost?.toString()} wei</span>
													</div>
												</div>
											</div>
										</Show>
									</div>
								</Show>

								<Show when={tab() === 'trace'}>
									<div class="trace-content">
										<Show
											when={data().bundlerTxHash}
											fallback={
												<div class="no-trace">
													No bundler transaction found for this UserOperation.
												</div>
											}
										>
											<div class="trace-prompt">
												<p>View the full execution trace of the bundler transaction:</p>
												<a href={`/app/tx/${data().bundlerTxHash}/debug`} class="trace-link">
													Open Debugger
												</a>
											</div>
										</Show>
									</div>
								</Show>
							</div>
						</>
					)}
				</Show>
			</Show>

			<style>{useropPageStyles}</style>
		</div>
	);
}

const useropPageStyles = `
  .userop-page {
    background: var(--color-bg);
    min-height: 100%;
  }

  .loading-state,
  .error-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 80px 24px;
    text-align: center;
    color: var(--color-text-muted);
  }

  .spinner {
    width: 32px;
    height: 32px;
    border: 3px solid var(--color-border);
    border-top-color: var(--color-primary);
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin-bottom: 16px;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  .back-link {
    color: var(--color-primary);
    font-size: 14px;
  }

  .tabs {
    display: flex;
    gap: 4px;
    padding: 0 24px;
    background: var(--color-bg-panel);
    border-bottom: 1px solid var(--color-border);
  }

  .tab {
    padding: 12px 16px;
    background: transparent;
    border: none;
    border-bottom: 2px solid transparent;
    font-size: 13px;
    color: var(--color-text-muted);
    cursor: pointer;
  }

  .tab:hover {
    color: var(--color-text);
  }

  .tab.active {
    color: var(--color-text);
    border-bottom-color: var(--color-primary);
  }

  .tab-content {
    padding: 0;
  }

  .overview-content {
    padding: 0;
  }

  .content-row {
    display: flex;
    gap: 24px;
    padding: 0 24px 24px;
  }

  .content-main {
    flex: 1;
  }

  .content-sidebar {
    width: 300px;
  }

  .detail-section {
    padding: 24px;
  }

  .detail-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 16px;
    margin-top: 12px;
  }

  .detail-item {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .detail-label {
    font-size: 12px;
    color: var(--color-text-muted);
  }

  .detail-value {
    font-size: 14px;
    font-weight: 500;
  }

  .trace-content {
    padding: 24px;
  }

  .trace-prompt {
    background: var(--color-bg-panel);
    padding: 16px;
    border-radius: 8px;
    border: 1px solid var(--color-border);
  }

  .trace-link {
    display: inline-block;
    margin-top: 8px;
    color: var(--color-primary);
  }

  .no-trace {
    padding: 16px;
    color: var(--color-text-muted);
  }

  .paymaster-info {
    margin-top: 16px;
    padding: 12px;
    background: var(--color-bg-panel);
    border-radius: 8px;
    border: 1px solid var(--color-border);
  }

  .info-title {
    font-size: 12px;
    color: var(--color-text-muted);
    margin-bottom: 8px;
  }

  .paymaster-link {
    font-size: 13px;
    color: var(--color-primary);
  }

  @media (max-width: 900px) {
    .content-row {
      flex-direction: column;
    }
    .content-sidebar {
      width: 100%;
    }
  }
`;
