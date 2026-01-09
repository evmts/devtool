import type { APIContext } from "astro";

// Mock data for dev mode
function getMockTx(hash: string) {
  // Generate deterministic mock data based on hash
  const hashNum = parseInt(hash.slice(2, 10), 16);
  const blockNum = 20000000 - (hashNum % 1000);
  const txIdx = hashNum % 100;

  return {
    hash,
    block_num: blockNum,
    tx_idx: txIdx,
    from: `0x${(1000 + hashNum % 1000).toString(16).padStart(40, '0')}`,
    to: hashNum % 5 === 0 ? null : `0x${(2000 + hashNum % 1000).toString(16).padStart(40, '0')}`,
    value: (BigInt(hashNum % 100) * 10n ** 17n).toString(),
    gas: "21000",
    gas_price: "1000000000",
    input: hashNum % 5 === 0 ? "0x6080604052" : "0x",
    nonce: hashNum % 100,
  };
}

export async function GET(context: APIContext) {
  const search = new URL(context.request.url).searchParams;

  const hash = search.get("hash");
  if (!hash) {
    return new Response(JSON.stringify({ error: "Transaction hash required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!/^0x[a-fA-F0-9]{64}$/.test(hash)) {
    return new Response(JSON.stringify({ error: "Invalid transaction hash format" }), {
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
    responseData = getMockTx(hash);
  } else {
    // Production path - would query D1
    try {
      // TODO: Implement real D1 query
      responseData = getMockTx(hash);
    } catch (err) {
      console.error("Failed to fetch transaction from D1:", err);
      responseData = getMockTx(hash);
    }
  }

  // Return as array to match API client expectation
  return new Response(JSON.stringify([responseData]), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
