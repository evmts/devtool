import type { APIContext } from "astro";

// Mock data for dev mode - real implementation requires worker-sync
function getMockBlocks(cursor?: string, direction?: string) {
  const baseNum = cursor ? parseInt(cursor) : 20000000;
  const blocks = [];
  const step = direction === "prev" ? 1 : -1;

  for (let i = 0; i < 10; i++) {
    const num = baseNum + (i * step);
    blocks.push({
      num,
      hash: `0x${num.toString(16).padStart(64, 'a')}`,
      timestamp: Math.floor(Date.now() / 1000) - i * 2,
      gas_used: "15000000",
      gas_limit: "30000000",
      base_fee_per_gas: "1000000000",
      tx_count: 100 + i,
      parent_hash: `0x${(num - 1).toString(16).padStart(64, 'b')}`,
      miner: "0x4200000000000000000000000000000000000011",
    });
  }

  const lastNum = blocks[blocks.length - 1]?.num ?? baseNum;
  return {
    blocks,
    next: String(lastNum - 1),
    prev: cursor ? String(baseNum + 10) : "",
  };
}

export async function GET(context: APIContext) {
  const search = new URL(context.request.url).searchParams;
  const cursor = search.get("cursor") || undefined;
  const direction = search.get("direction") || undefined;

  // Validate direction
  if (direction && direction !== "next" && direction !== "prev") {
    return new Response(
      JSON.stringify({ error: "Invalid direction" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const data = getMockBlocks(cursor, direction);

  return new Response(JSON.stringify(data), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=2",
    },
  });
}
