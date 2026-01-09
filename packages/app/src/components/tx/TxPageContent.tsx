import { createSignal, createEffect, Show, Switch, Match } from "solid-js";
import type { Hash } from "@devtool/shared";
import TxHeader, { type TxHeaderData } from "./TxHeader";
import TxTabs, { type TabId } from "./TxTabs";
import TxOverview, { type TxOverviewData } from "./TxOverview";
import TxTrace from "./TxTrace";
import TxEvents, { type TxEvent } from "./TxEvents";
import TxStateChanges, { type AccountStateChange } from "./TxStateChanges";
import { type TraceCall, assignCallIds } from "../TraceTree";

interface Props {
  hash: Hash;
}

interface TxData {
  header: TxHeaderData;
  overview: TxOverviewData;
  trace: TraceCall[];
  events: TxEvent[];
  stateChanges: AccountStateChange[];
}

export default function TxPageContent(props: Props) {
  const [loading, setLoading] = createSignal(true);
  const [error, setError] = createSignal<string | null>(null);
  const [txData, setTxData] = createSignal<TxData | null>(null);
  const [activeTab, setActiveTab] = createSignal<TabId>("overview");

  async function fetchTxData(hash: string): Promise<TxData> {
    // Mock data for development
    await new Promise(r => setTimeout(r, 300));

    return {
      header: {
        hash,
        status: "success",
        blockNumber: 20000000,
        timestamp: Math.floor(Date.now() / 1000) - 3600,
        gasUsed: BigInt(45000),
        gasLimit: BigInt(100000),
        effectiveGasPrice: BigInt(1000000000),
      },
      overview: {
        from: "0x742d35Cc6634C0532925a3b844Bc9e7595f5E123",
        to: "0x1234567890abcdef1234567890abcdef12345678",
        value: BigInt("1000000000000000000"),
        input: "0xa9059cbb000000000000000000000000abcdef1234567890abcdef1234567890abcdef120000000000000000000000000000000000000000000000000de0b6b3a7640000",
        nonce: 42,
        methodName: "transfer",
        decodedInput: [
          { name: "recipient", type: "address", value: "0xabcdef1234567890abcdef1234567890abcdef12" },
          { name: "amount", type: "uint256", value: "1000000000000000000" },
        ],
      },
      trace: [{
        type: "CALL",
        from: "0x742d35Cc6634C0532925a3b844Bc9e7595f5E123",
        to: "0x1234567890abcdef1234567890abcdef12345678",
        function: "transfer(address,uint256)",
        input: "0xa9059cbb...",
        output: "0x0000...0001",
        value: "1000000000000000000",
        gasUsed: 45000,
        gasProvided: 100000,
        depth: 0,
        children: [],
      }],
      events: [{
        name: "Transfer",
        signature: "Transfer(address,address,uint256)",
        contractAddress: "0x1234567890abcdef1234567890abcdef12345678",
        contractName: "USDC",
        topics: [
          "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
          "0x000000000000000000000000742d35cc6634c0532925a3b844bc9e7595f5e123",
          "0x000000000000000000000000abcdef1234567890abcdef1234567890abcdef12",
        ],
        data: "0x0000000000000000000000000000000000000000000000000de0b6b3a7640000",
        decodedParams: [
          { name: "from", type: "address", value: "0x742d35Cc6634C0532925a3b844Bc9e7595f5E123", indexed: true },
          { name: "to", type: "address", value: "0xabcdef1234567890abcdef1234567890abcdef12", indexed: true },
          { name: "value", type: "uint256", value: "1000000000000000000", indexed: false },
        ],
        logIndex: 0,
      }],
      stateChanges: [{
        address: "0x742d35Cc6634C0532925a3b844Bc9e7595f5E123",
        name: "Sender",
        isContract: false,
        balanceBefore: "10000000000000000000",
        balanceAfter: "9000000000000000000",
        nonceBefore: 41,
        nonceAfter: 42,
      }],
    };
  }

  async function loadTx() {
    setLoading(true);
    setError(null);

    try {
      const data = await fetchTxData(props.hash);
      assignCallIds(data.trace); // Assign stable IDs for selection/rendering
      setTxData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load transaction");
    } finally {
      setLoading(false);
    }
  }

  createEffect(() => {
    loadTx();
  });

  const handleOpenDebugger = () => {
    window.location.href = `/app/tx/${props.hash}/debug`;
  };

  return (
    <div class="tx-page-content">
      <Show when={loading()}>
        <div class="loading-state">
          <div class="spinner" />
          <p>Loading transaction...</p>
        </div>
      </Show>

      <Show when={error()}>
        <div class="error-state">
          <h1>Transaction Not Found</h1>
          <p>{error()}</p>
          <button type="button" class="retry-btn" onClick={loadTx}>Retry</button>
          <a href="/app" class="back-link">Back to Dashboard</a>
        </div>
      </Show>

      <Show when={!loading() && !error() && txData()}>
        {(data) => (
          <>
            <TxHeader
              tx={data().header}
              onOpenDebugger={handleOpenDebugger}
            />
            <TxTabs
              activeTab={activeTab()}
              onTabChange={setActiveTab}
              eventCount={data().events.length}
              stateChangeCount={data().stateChanges.length}
            />
            <div class="tab-content">
              <Switch>
                <Match when={activeTab() === "overview"}>
                  <TxOverview
                    data={data().overview}
                    callTrace={data().trace}
                  />
                </Match>
                <Match when={activeTab() === "trace"}>
                  <TxTrace
                    calls={data().trace}
                  />
                </Match>
                <Match when={activeTab() === "events"}>
                  <TxEvents events={data().events} />
                </Match>
                <Match when={activeTab() === "state"}>
                  <TxStateChanges changes={data().stateChanges} />
                </Match>
              </Switch>
            </div>
          </>
        )}
      </Show>
    </div>
  );
}
