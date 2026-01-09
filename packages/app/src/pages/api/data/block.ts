import type { APIContext } from "astro";

// Mock data for dev mode
function getMockBlock(blockNumber: number) {
  const now = Math.floor(Date.now() / 1000);
  const age = Math.max(0, 20000000 - blockNumber);
  return {
    num: blockNumber,
    hash: `0x${blockNumber.toString(16).padStart(64, 'a')}`,
    timestamp: now - age * 2,
    gas_used: "15000000",
    gas_limit: "30000000",
    base_fee_per_gas: "1000000000",
    tx_count: 100 + (blockNumber % 50),
    parent_hash: blockNumber > 0 ? `0x${(blockNumber - 1).toString(16).padStart(64, 'b')}` : `0x${'0'.repeat(64)}`,
    miner: "0x4200000000000000000000000000000000000011",
  };
}

export async function GET(context: APIContext) {
  const search = new URL(context.request.url).searchParams;

  const numberParam = search.get("number");
  if (!numberParam) {
    return new Response(JSON.stringify({ error: "Block number required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const blockNumber = parseInt(numberParam, 10);
  if (isNaN(blockNumber) || blockNumber < 0) {
    return new Response(JSON.stringify({ error: "Invalid block number" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Check if D1 is available
  const runtime = context.locals.runtime as { env?: { DB?: unknown } } | undefined;
  const hasD1 = !!runtime?.env?.DB;

  let responseData;

  if (!hasD1) {
    // Return mock data in dev mode
    responseData = getMockBlock(blockNumber);
  } else {
    // Production path - would query D1
    try {
      // TODO: Implement real D1 query
      responseData = getMockBlock(blockNumber);
    } catch (err) {
      console.error("Failed to fetch block from D1:", err);
      responseData = getMockBlock(blockNumber);
    }
  }

  // Return as array to match API client expectation
  return new Response(JSON.stringify([responseData]), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=60",
    },
  });
}
