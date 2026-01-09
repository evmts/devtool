import { type Address, type Hash, toHash } from '@devtool/shared';
import { Show, createResource, createSignal } from 'solid-js';
import { fetchContractArtifact } from '../../lib/contracts';
import {
	getBalance,
	getBlockByNumber,
	getBlockNumber,
	getBytecode,
	getTransactionCount,
	getTransactionReceipt,
} from '../../lib/rpc';
import AddressHeader from './AddressHeader';
import AddressTxList from './AddressTxList';

interface AddressInfo {
	address: Address;
	balance: bigint;
	nonce: bigint;
	isContract: boolean;
	isSmartAccount: boolean;
	contractName?: string;
}

interface AddressTx {
	hash: Hash;
	blockNumber: bigint;
	from: Address;
	to?: Address;
	value: bigint;
	methodName?: string;
	status: 'success' | 'revert' | 'error';
	timestamp: Date;
}

interface Props {
	address: Address;
}

async function fetchAddressInfo(addr: Address): Promise<AddressInfo> {
	const [balance, nonce, bytecode, artifact] = await Promise.all([
		getBalance(addr),
		getTransactionCount(addr),
		getBytecode(addr),
		fetchContractArtifact(addr),
	]);

	const isContract = bytecode !== '0x' && bytecode !== '0x0';
	const isSmartAccount =
		artifact?.abi?.some((item) => item.type === 'function' && item.name === 'validateUserOp') ??
		false;

	return {
		address: addr,
		balance,
		nonce,
		isContract,
		isSmartAccount,
		contractName: artifact?.name,
	};
}

async function fetchTransactions(address: Address) {
	const matchesAddress = (value?: string | null) => value?.toLowerCase() === address.toLowerCase();

	try {
		const latestBlock = await getBlockNumber();
		const maxBlocksToScan = 200;
		const limit = 20;
		const results: AddressTx[] = [];

		let blocksScanned = 0;
		for (
			let blockNum = latestBlock;
			blockNum >= 0 && blocksScanned < maxBlocksToScan && results.length < limit;
			blockNum--, blocksScanned++
		) {
			const block = await getBlockByNumber(`0x${blockNum.toString(16)}`, true);
			if (!block) continue;

			const timestamp = new Date(Number.parseInt(block.timestamp, 16) * 1000);
			for (const tx of block.transactions) {
				if (typeof tx === 'string') continue;
				if (!matchesAddress(tx.from) && !matchesAddress(tx.to)) continue;

				const receipt = await getTransactionReceipt(tx.hash);
				const status =
					receipt?.status === '0x1' || receipt?.status === '0x01'
						? 'success'
						: receipt
							? 'revert'
							: 'error';

				results.push({
					hash: toHash(tx.hash as `0x${string}`),
					blockNumber: BigInt(blockNum),
					from: tx.from as Address,
					to: tx.to ? (tx.to as Address) : undefined,
					value: BigInt(tx.value),
					status,
					timestamp,
				});

				if (results.length >= limit) break;
			}
		}

		return results;
	} catch {
		return [];
	}
}

export default function AddressPageContent(props: Props) {
	const [tab, setTab] = createSignal<'txs' | 'internal' | 'tokens'>('txs');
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
								class={`tab ${tab() === 'txs' ? 'active' : ''}`}
								onClick={() => setTab('txs')}
							>
								Transactions
							</button>
							<button
								type="button"
								class={`tab ${tab() === 'internal' ? 'active' : ''}`}
								onClick={() => setTab('internal')}
							>
								Internal Txs
							</button>
							<button
								type="button"
								class={`tab ${tab() === 'tokens' ? 'active' : ''}`}
								onClick={() => setTab('tokens')}
							>
								Token Transfers
							</button>
						</div>

						<Show when={tab() === 'txs'}>
							<AddressTxList
								address={props.address}
								transactions={transactions() ?? []}
								isLoading={transactions.loading}
								hasMore={false}
							/>
						</Show>

						<Show when={tab() === 'internal'}>
							<div class="coming-soon">Internal transactions coming soon</div>
						</Show>

						<Show when={tab() === 'tokens'}>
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
