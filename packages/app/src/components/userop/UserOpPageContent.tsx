import { createSignal, createResource, Show } from "solid-js";
import UserOpHeader from "./UserOpHeader";
import UserOpLifecycle from "./UserOpLifecycle";
import BundlerTxLink from "./BundlerTxLink";
import { fetchUserOpByHash, buildLifecycleSteps } from "../../lib/userop";
import type { Hash, Address } from "@devtool/shared";

interface Props {
  hash: Hash;
}

export default function UserOpPageContent(props: Props) {
  const [tab, setTab] = createSignal<"overview" | "details" | "trace">(
    "overview"
  );
  const [userOpInfo] = createResource(() => props.hash, fetchUserOpByHash);

  // Mock data for demo - replace with actual fetch
  const mockInfo = () => ({
    hash: props.hash,
    status: "included" as const,
    sender: "0x1234567890123456789012345678901234567890" as Address,
    nonce: BigInt(5),
    entryPoint: "0x0000000071727De22E5E9d8BAf0edAc6f37da032" as Address,
    bundlerTxHash:
      "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890" as Hash,
    blockNumber: BigInt(12345678),
    timestamp: new Date(),
    validationGasUsed: BigInt(50000),
    executionGasUsed: BigInt(150000),
    success: true,
  });

  const info = () => userOpInfo() ?? mockInfo();
  const lifecycleSteps = () => buildLifecycleSteps(info());

  return (
    <div class="userop-page">
      <UserOpHeader info={info()} isLoading={userOpInfo.loading} />

      <div class="tabs">
        <button
          type="button"
          class={`tab ${tab() === "overview" ? "active" : ""}`}
          onClick={() => setTab("overview")}
        >
          Overview
        </button>
        <button
          type="button"
          class={`tab ${tab() === "details" ? "active" : ""}`}
          onClick={() => setTab("details")}
        >
          UserOp Details
        </button>
        <button
          type="button"
          class={`tab ${tab() === "trace" ? "active" : ""}`}
          onClick={() => setTab("trace")}
        >
          Trace
        </button>
      </div>

      <div class="tab-content">
        <Show when={tab() === "overview"}>
          <div class="overview-content">
            <div class="content-row">
              <div class="content-main">
                <UserOpLifecycle
                  steps={lifecycleSteps()}
                  bundlerTxHash={info().bundlerTxHash}
                  isLoading={userOpInfo.loading}
                />
              </div>
              <div class="content-sidebar">
                <BundlerTxLink
                  txHash={info().bundlerTxHash}
                  bundlerName="Pimlico"
                />

                <Show when={info().paymaster}>
                  <div class="paymaster-info">
                    <div class="info-title">Paymaster</div>
                    <a
                      href={`/app/address/${info().paymaster}`}
                      class="paymaster-link"
                    >
                      {info().paymaster?.slice(0, 10)}...
                      {info().paymaster?.slice(-8)}
                    </a>
                  </div>
                </Show>
              </div>
            </div>
          </div>
        </Show>

        <Show when={tab() === "details"}>
          <div class="details-content">
            <div class="detail-section">
              <h3>UserOperation Fields</h3>
              <div class="detail-grid">
                <div class="detail-item">
                  <span class="detail-label">Sender</span>
                  <a
                    href={`/app/address/${info().sender}`}
                    class="detail-value link"
                  >
                    {info().sender}
                  </a>
                </div>
                <div class="detail-item">
                  <span class="detail-label">Nonce</span>
                  <span class="detail-value">{info().nonce.toString()}</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">EntryPoint</span>
                  <a
                    href={`/app/contract/${info().entryPoint}`}
                    class="detail-value link"
                  >
                    {info().entryPoint}
                  </a>
                </div>
              </div>
            </div>

            <Show when={info().actualGasCost}>
              <div class="detail-section">
                <h3>Gas</h3>
                <div class="detail-grid">
                  <div class="detail-item">
                    <span class="detail-label">Validation Gas</span>
                    <span class="detail-value">
                      {info().validationGasUsed?.toString()}
                    </span>
                  </div>
                  <div class="detail-item">
                    <span class="detail-label">Execution Gas</span>
                    <span class="detail-value">
                      {info().executionGasUsed?.toString()}
                    </span>
                  </div>
                  <div class="detail-item">
                    <span class="detail-label">Actual Gas Cost</span>
                    <span class="detail-value">
                      {info().actualGasCost?.toString()} wei
                    </span>
                  </div>
                </div>
              </div>
            </Show>
          </div>
        </Show>

        <Show when={tab() === "trace"}>
          <div class="trace-content">
            <Show
              when={info().bundlerTxHash}
              fallback={
                <div class="no-trace">
                  No bundler transaction found for this UserOperation.
                </div>
              }
            >
              <div class="trace-prompt">
                <p>
                  View the full execution trace of the bundler transaction:
                </p>
                <a
                  href={`/app/tx/${info().bundlerTxHash}/debug`}
                  class="trace-link"
                >
                  Open Debugger
                </a>
              </div>
            </Show>
          </div>
        </Show>
      </div>

      <style>{useropPageStyles}</style>
    </div>
  );
}

const useropPageStyles = `
  .userop-page {
    background: var(--color-bg);
    min-height: 100%;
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
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding-top: 20px;
  }

  .paymaster-info {
    padding: 16px;
    background: var(--color-bg-panel);
    border: 1px solid var(--color-border);
    border-radius: 8px;
  }

  .info-title {
    font-size: 11px;
    color: var(--color-text-muted);
    text-transform: uppercase;
    margin-bottom: 8px;
  }

  .paymaster-link {
    font-family: var(--font-mono);
    font-size: 13px;
    color: var(--color-primary);
    text-decoration: none;
  }

  .paymaster-link:hover {
    text-decoration: underline;
  }

  .details-content {
    padding: 24px;
  }

  .detail-section {
    margin-bottom: 32px;
  }

  .detail-section h3 {
    font-size: 14px;
    font-weight: 600;
    margin-bottom: 16px;
  }

  .detail-grid {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .detail-item {
    display: flex;
    gap: 16px;
  }

  .detail-label {
    width: 140px;
    font-size: 13px;
    color: var(--color-text-muted);
    flex-shrink: 0;
  }

  .detail-value {
    font-size: 13px;
    font-family: var(--font-mono);
    color: var(--color-text);
    word-break: break-all;
  }

  .detail-value.link {
    color: var(--color-primary);
    text-decoration: none;
  }

  .detail-value.link:hover {
    text-decoration: underline;
  }

  .trace-content {
    padding: 24px;
  }

  .no-trace {
    padding: 60px 20px;
    text-align: center;
    color: var(--color-text-muted);
  }

  .trace-prompt {
    padding: 40px;
    text-align: center;
  }

  .trace-prompt p {
    margin-bottom: 16px;
    color: var(--color-text-muted);
  }

  .trace-link {
    display: inline-block;
    padding: 10px 24px;
    background: var(--color-primary);
    border-radius: 6px;
    color: white;
    text-decoration: none;
    font-size: 14px;
  }

  .trace-link:hover {
    opacity: 0.9;
  }

  @media (max-width: 768px) {
    .content-row {
      flex-direction: column;
    }

    .content-sidebar {
      width: 100%;
    }
  }
`;
