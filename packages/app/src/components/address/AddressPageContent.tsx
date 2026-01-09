import { createSignal, createResource, Show } from "solid-js";
import type { Address } from "@devtool/shared";
import AddressHeader from "./AddressHeader";
import AddressTxList from "./AddressTxList";

interface AddressInfo {
  address: Address;
  balance: bigint;
  nonce: bigint;
  isContract: boolean;
  isSmartAccount: boolean;
  contractName?: string;
}

interface Props {
  address: Address;
}

async function fetchAddressInfo(addr: Address): Promise<AddressInfo> {
  // Mock data for development
  await new Promise(r => setTimeout(r, 200));
  return {
    address: addr,
    balance: BigInt("1000000000000000000"),
    nonce: BigInt(42),
    isContract: addr.toLowerCase().startsWith("0x42"),
    isSmartAccount: false,
    contractName: addr.toLowerCase().startsWith("0x42") ? "USDC" : undefined,
  };
}

async function fetchTransactions(_addr: Address) {
  // Mock empty for now
  await new Promise(r => setTimeout(r, 100));
  return [];
}

export default function AddressPageContent(props: Props) {
  const [tab, setTab] = createSignal<"txs" | "internal" | "tokens">("txs");
  const [info] = createResource(() => props.address, fetchAddressInfo);
  const [transactions] = createResource(() => props.address, fetchTransactions);

  return (
    <div class="address-page">
      <Show when={info.loading}>
        <div class="loading-state">
          <div class="spinner" />
          <p>Loading address...</p>
        </div>
      </Show>

      <Show when={info.error}>
        <div class="error-state">
          <h1>Error Loading Address</h1>
          <p>{String(info.error)}</p>
        </div>
      </Show>

      <Show when={!info.loading && !info.error && info()}>
        {(data) => (
          <>
            <AddressHeader info={data()} isLoading={false} />

            <div class="tabs">
              <button
                type="button"
                class={`tab ${tab() === "txs" ? "active" : ""}`}
                onClick={() => setTab("txs")}
              >
                Transactions
              </button>
              <button
                type="button"
                class={`tab ${tab() === "internal" ? "active" : ""}`}
                onClick={() => setTab("internal")}
              >
                Internal Txs
              </button>
              <button
                type="button"
                class={`tab ${tab() === "tokens" ? "active" : ""}`}
                onClick={() => setTab("tokens")}
              >
                Token Transfers
              </button>
            </div>

            <Show when={tab() === "txs"}>
              <AddressTxList
                address={props.address}
                transactions={transactions() ?? []}
                isLoading={transactions.loading}
                hasMore={false}
              />
            </Show>

            <Show when={tab() === "internal"}>
              <div class="coming-soon">Internal transactions coming soon</div>
            </Show>

            <Show when={tab() === "tokens"}>
              <div class="coming-soon">Token transfers coming soon</div>
            </Show>
          </>
        )}
      </Show>
      <style>{`
        .address-page {
          background: var(--color-bg);
          min-height: calc(100vh - 60px);
        }

        .loading-state,
        .error-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 80px 20px;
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

        .coming-soon {
          padding: 60px 20px;
          text-align: center;
          color: var(--color-text-muted);
        }
      `}</style>
    </div>
  );
}
