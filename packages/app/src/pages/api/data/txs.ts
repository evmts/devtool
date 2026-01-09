import type { APIContext } from "astro";

// Mock data for dev mode
function getMockTxs(limit: number, blockNumber?: number) {
  const txs = [];
  const baseBlock = blockNumber ?? 20000000;

  for (let i = 0; i < limit; i++) {
    const txBlock = blockNumber ?? baseBlock - Math.floor(i / 3);
    txs.push({
      hash: `0x${(i + 1).toString(16).padStart(64, 'c')}`,
      block_num: txBlock,
      tx_idx: blockNumber ? i : i % 100,
      from: `0x${(1000 + i).toString(16).padStart(40, '0')}`,
      to: i % 5 === 0 ? null : `0x${(2000 + i).toString(16).padStart(40, '0')}`,
      value: (BigInt(i) * 10n ** 17n).toString(),
      gas: "21000",
      gas_price: "1000000000",
      input: i % 5 === 0 ? "0x6080604052" : "0x",
      nonce: i,
    });
  }
  return txs;
}

export async function GET(context: APIContext) {
  const search = new URL(context.request.url).searchParams;

  const limitParam = search.get("limit");
  const blockParam = search.get("block");

  // Validate and clamp limit
  const parsedLimit = limitParam ? parseInt(limitParam, 10) : 10;
  if (isNaN(parsedLimit) || parsedLimit < 1) {
    return new Response(JSON.stringify({ error: "Invalid limit parameter" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  const limit = Math.min(parsedLimit, 100); // Cap at 100

  // Validate block if provided
  const parsedBlock = blockParam ? parseInt(blockParam, 10) : undefined;
  if (blockParam && (isNaN(parsedBlock!) || parsedBlock! < 0)) {
    return new Response(JSON.stringify({ error: "Invalid block parameter" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  const block = parsedBlock;

  // Check if D1 is available
  const runtime = context.locals.runtime as { env?: { DB?: unknown } } | undefined;
  const hasD1 = !!runtime?.env?.DB;

  let responseData;

  if (!hasD1) {
    // Return mock data in dev mode
    responseData = getMockTxs(limit, block);
  } else {
    // Production path - would query D1
    try {
      // TODO: Implement real D1 query
      responseData = getMockTxs(limit, block);
    } catch (err) {
      console.error("Failed to fetch transactions from D1:", err);
      responseData = getMockTxs(limit, block);
    }
  }

  return new Response(JSON.stringify(responseData), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=2",
    },
  });
}
