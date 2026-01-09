import { getIndexSupplyApiKey, mapIndexSupplyRows, queryIndexSupply } from '@/lib/indexsupply';
import { buildTxByHashQuery, toHash } from '@devtool/shared';
import type { APIContext } from 'astro';

export async function GET(context: APIContext) {
	const search = new URL(context.request.url).searchParams;

	const hash = search.get('hash');
	if (!hash) {
		return new Response(JSON.stringify({ error: 'Transaction hash required' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	if (!/^0x[a-fA-F0-9]{64}$/.test(hash)) {
		return new Response(JSON.stringify({ error: 'Invalid transaction hash format' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	const apiKey = getIndexSupplyApiKey(context.locals);
	if (!apiKey) {
		return new Response(JSON.stringify({ error: 'IndexSupply API key not configured' }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	const query = buildTxByHashQuery({ hash: toHash(hash as `0x${string}`) });

	try {
		const response = await queryIndexSupply({ apiKey, query });
		const rows = mapIndexSupplyRows<{
			hash: string;
			block_num: string | number;
			tx_idx: string | number;
			from: string;
			to: string | null;
			value: string | number;
			gas: string | number;
			gas_price: string | number;
			input: string;
			nonce: string | number;
		}>(response);

		if (rows.length === 0) {
			return new Response(JSON.stringify([]), {
				status: 200,
				headers: {
					'Content-Type': 'application/json',
					'Cache-Control': 'public, max-age=5',
				},
			});
		}

		const tx = rows[0];
		if (!tx) {
			return new Response(JSON.stringify([]), {
				status: 200,
				headers: {
					'Content-Type': 'application/json',
					'Cache-Control': 'public, max-age=5',
				},
			});
		}
		const responseData = {
			hash: tx.hash,
			block_num: Number(tx.block_num),
			tx_idx: Number(tx.tx_idx),
			from: tx.from,
			to: tx.to,
			value: String(tx.value),
			gas: String(tx.gas),
			gas_price: String(tx.gas_price),
			input: tx.input,
			nonce: Number(tx.nonce),
		};

		return new Response(JSON.stringify([responseData]), {
			headers: {
				'Content-Type': 'application/json',
				'Cache-Control': 'public, max-age=3600',
			},
		});
	} catch (err) {
		console.error('Failed to fetch transaction from IndexSupply:', err);
		return new Response(JSON.stringify({ error: 'Failed to fetch transaction' }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		});
	}
}
