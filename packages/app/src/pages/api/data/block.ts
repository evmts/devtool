import { getIndexSupplyApiKey, mapIndexSupplyRows, queryIndexSupply } from '@/lib/indexsupply';
import { buildBlockByNumberQuery } from '@devtool/shared';
import type { APIContext } from 'astro';

export async function GET(context: APIContext) {
	const search = new URL(context.request.url).searchParams;

	const numberParam = search.get('number');
	if (!numberParam) {
		return new Response(JSON.stringify({ error: 'Block number required' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	const blockNumber = Number.parseInt(numberParam, 10);
	if (!Number.isFinite(blockNumber) || blockNumber < 0) {
		return new Response(JSON.stringify({ error: 'Invalid block number' }), {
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

	const query = buildBlockByNumberQuery({ blockNumber });

	try {
		const response = await queryIndexSupply({ apiKey, query });
		const rows = mapIndexSupplyRows<{
			num: string | number;
			hash: string;
			parent_hash?: string | null;
			timestamp: string | number;
			gas_used: string | number;
			gas_limit: string | number;
			base_fee_per_gas: string | number | null;
			tx_count: string | number;
			miner?: string | null;
		}>(response);

		const block = rows[0];
		if (!block) {
			return new Response(JSON.stringify([]), {
				headers: {
					'Content-Type': 'application/json',
					'Cache-Control': 'public, max-age=60',
				},
			});
		}
		const responseData = {
			num: Number(block.num),
			hash: block.hash,
			parent_hash: block.parent_hash ?? undefined,
			timestamp: Number(block.timestamp),
			gas_used: String(block.gas_used),
			gas_limit: String(block.gas_limit),
			base_fee_per_gas: block.base_fee_per_gas === null ? null : String(block.base_fee_per_gas),
			tx_count: Number(block.tx_count),
			miner: block.miner ?? undefined,
		};

		return new Response(JSON.stringify([responseData]), {
			headers: {
				'Content-Type': 'application/json',
				'Cache-Control': 'public, max-age=60',
			},
		});
	} catch (err) {
		console.error('Failed to fetch block from IndexSupply:', err);
		return new Response(JSON.stringify({ error: 'Failed to fetch block' }), {
			status: 500,
			headers: { 'Content-Type': 'application/json' },
		});
	}
}
