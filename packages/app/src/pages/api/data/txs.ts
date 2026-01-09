import type { APIContext } from 'astro';

// Mock data for dev mode - real implementation requires JSON_RPC_URL
function getMockTxs(limit: number, blockNum?: number) {
  const baseBlock = blockNum ?? 20000000;
  const txs = [];

  for (let i = 0; i < Math.min(limit, 20); i++) {
    const hash = `0x${(baseBlock * 1000 + i).toString(16).padStart(64, 'f')}`;
    txs.push({
      hash,
      block_num: baseBlock - Math.floor(i / 5),
      tx_idx: i % 5,
      from: `0x${(i + 1).toString(16).padStart(40, '1')}`,
      to: i % 3 === 0 ? null : `0x${(i + 100).toString(16).padStart(40, '2')}`,
      value: (BigInt(i) * BigInt(10 ** 17)).toString(),
      gas: "21000",
      gas_price: "1000000000",
      max_fee_per_gas: null,
      max_priority_fee_per_gas: null,
      input: i % 3 === 0 ? "0x" + "a".repeat(100) : "0x",
      nonce: i,
      type: i % 2,
    });
  }

  return txs;
}

export async function GET(context: APIContext) {
  const search = new URL(context.request.url).searchParams;

  const limitParam = search.get('limit');
  const blockParam = search.get('block');

  // Validate and clamp limit
  const parsedLimit = limitParam ? Number.parseInt(limitParam, 10) : 10;
  if (Number.isNaN(parsedLimit) || parsedLimit < 1) {
    return new Response(JSON.stringify({ error: 'Invalid limit parameter' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  const limit = Math.min(parsedLimit, 100);

  // Validate block if provided
  let parsedBlock: number | undefined;
  if (blockParam) {
    parsedBlock = Number.parseInt(blockParam, 10);
    if (Number.isNaN(parsedBlock) || parsedBlock < 0) {
      return new Response(JSON.stringify({ error: 'Invalid block parameter' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  // Return mock data for development
  const txs = getMockTxs(limit, parsedBlock);

  return new Response(JSON.stringify(txs), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=2',
    },
  });
}
