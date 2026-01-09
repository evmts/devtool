import { createSignal, createResource, Show } from "solid-js";
import ContractCode from "./ContractCode";
import ContractABI from "./ContractABI";
import type { Address, Abi } from "@devtool/shared";

interface ContractPageContentProps {
  address: Address;
}

interface ContractInfo {
  name?: string;
  isVerified: boolean;
  sources?: Array<{ name: string; content: string }>;
  abi?: Abi;
  bytecode?: string;
}

// Mock data fetch - replace with actual worker-contracts API
async function fetchContractInfo(addr: Address): Promise<ContractInfo> {
  // TODO: Fetch from worker-contracts
  return {
    name: undefined,
    isVerified: false,
    bytecode: "0x608060405234801561001057600080fd5b50...", // Truncated
  };
}

function shortenAddress(addr: string): string {
  return addr.slice(0, 10) + "..." + addr.slice(-8);
}

export default function ContractPageContent(props: ContractPageContentProps) {
  const [tab, setTab] = createSignal<"overview" | "code" | "abi">("code");
  const [contract] = createResource(() => props.address, fetchContractInfo);

  function copyAddress() {
    navigator.clipboard.writeText(props.address);
  }

  return (
    <div class="contract-page">
      <div class="contract-header">
        <div class="header-main">
          <div class="contract-name">
            <Show when={contract()?.name} fallback="Unverified Contract">
              {contract()!.name}
            </Show>
          </div>
          <div class="address-row">
            <span class="address-value">{shortenAddress(props.address)}</span>
            <button type="button" class="copy-btn" onClick={copyAddress}>
              Copy
            </button>
            <Show when={contract()?.isVerified}>
              <span class="verified-badge">Verified</span>
            </Show>
          </div>
        </div>

        <div class="header-actions">
          <a href={"/app/simulate?to=" + props.address} class="action-btn primary">
            Simulate
          </a>
          <a href={"/app/address/" + props.address} class="action-btn">
            View Address
          </a>
        </div>
      </div>

      <div class="tabs">
        <button
          type="button"
          class={"tab " + (tab() === "overview" ? "active" : "")}
          onClick={() => setTab("overview")}
        >
          Overview
        </button>
        <button
          type="button"
          class={"tab " + (tab() === "code" ? "active" : "")}
          onClick={() => setTab("code")}
        >
          Code
        </button>
        <button
          type="button"
          class={"tab " + (tab() === "abi" ? "active" : "")}
          onClick={() => setTab("abi")}
          disabled={!contract()?.abi}
        >
          ABI
        </button>
      </div>

      <div class="tab-content">
        <Show when={contract.loading}>
          <div class="loading-state">Loading contract info...</div>
        </Show>

        <Show when={!contract.loading && contract()}>
          <Show when={tab() === "overview"}>
            <div class="overview-content">
              <div class="overview-section">
                <h3>Contract Info</h3>
                <div class="info-grid">
                  <div class="info-item">
                    <span class="info-label">Status</span>
                    <span class="info-value">
                      {contract()?.isVerified ? "Verified" : "Not Verified"}
                    </span>
                  </div>
                  <Show when={contract()?.name}>
                    <div class="info-item">
                      <span class="info-label">Contract Name</span>
                      <span class="info-value">{contract()?.name}</span>
                    </div>
                  </Show>
                  <Show when={contract()?.sources}>
                    <div class="info-item">
                      <span class="info-label">Source Files</span>
                      <span class="info-value">
                        {contract()?.sources?.length} file(s)
                      </span>
                    </div>
                  </Show>
                </div>
              </div>
            </div>
          </Show>

          <Show when={tab() === "code"}>
            <ContractCode
              name={contract()?.name}
              sources={contract()?.sources}
              bytecode={contract()?.bytecode}
              isVerified={contract()?.isVerified ?? false}
            />
          </Show>

          <Show when={tab() === "abi" && contract()?.abi}>
            <ContractABI abi={contract()!.abi!} address={props.address} />
          </Show>
        </Show>
      </div>

      <style>{`
        .contract-page {
          display: flex;
          flex-direction: column;
          height: 100%;
          min-height: calc(100vh - 60px);
          background: var(--color-bg);
        }

        .contract-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: 20px 24px;
          background: var(--color-bg-panel);
          border-bottom: 1px solid var(--color-border);
        }

        .contract-name {
          font-size: 18px;
          font-weight: 600;
          margin-bottom: 8px;
        }

        .address-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .address-value {
          font-family: var(--font-mono);
          font-size: 13px;
          color: var(--color-text-muted);
        }

        .copy-btn {
          padding: 2px 8px;
          background: transparent;
          border: 1px solid var(--color-border);
          border-radius: 4px;
          font-size: 11px;
          color: var(--color-text-muted);
          cursor: pointer;
        }

        .copy-btn:hover {
          border-color: var(--color-text);
          color: var(--color-text);
        }

        .verified-badge {
          padding: 2px 8px;
          background: rgba(16, 185, 129, 0.15);
          border-radius: 12px;
          font-size: 11px;
          font-weight: 600;
          color: #10b981;
        }

        .header-actions {
          display: flex;
          gap: 8px;
        }

        .action-btn {
          padding: 8px 16px;
          background: transparent;
          border: 1px solid var(--color-border);
          border-radius: 6px;
          font-size: 13px;
          color: var(--color-text);
          text-decoration: none;
          cursor: pointer;
        }

        .action-btn:hover {
          border-color: var(--color-text-muted);
        }

        .action-btn.primary {
          background: var(--color-primary);
          border-color: var(--color-primary);
          color: white;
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

        .tab:hover:not(:disabled) {
          color: var(--color-text);
        }

        .tab.active {
          color: var(--color-text);
          border-bottom-color: var(--color-primary);
        }

        .tab:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .tab-content {
          flex: 1;
          overflow: hidden;
        }

        .loading-state {
          padding: 60px 20px;
          text-align: center;
          color: var(--color-text-muted);
        }

        .overview-content {
          padding: 24px;
        }

        .overview-section h3 {
          margin-bottom: 16px;
          font-size: 14px;
          font-weight: 600;
        }

        .info-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
        }

        .info-item {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .info-label {
          font-size: 11px;
          color: var(--color-text-muted);
          text-transform: uppercase;
        }

        .info-value {
          font-size: 14px;
          color: var(--color-text);
        }

        @media (max-width: 768px) {
          .contract-header {
            flex-direction: column;
            gap: 16px;
          }

          .header-actions {
            width: 100%;
          }

          .action-btn {
            flex: 1;
            text-align: center;
          }
        }
      `}</style>
    </div>
  );
}
