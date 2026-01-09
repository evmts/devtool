import type { APIContext } from "astro";

// Mock data for dev mode - real implementation requires worker-sync
function getMockBlocks(cursor?: string, direction?: string) {
  const parsed = cursor ? parseInt(cursor, 10) : NaN;
  const baseNum = Number.isNaN(parsed) ? 20000000 : parsed;
  const blocks = [];

  // For "next" we go backwards (newer to older), for "prev" we go forwards
  for (let i = 0; i < 10; i++) {
    const num = direction === "prev" ? baseNum + i : baseNum - i;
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

  const firstNum = blocks[0]?.num ?? baseNum;
  const lastNum = blocks[blocks.length - 1]?.num ?? baseNum;

  // Cursors for pagination:
  // - next: continue in same direction (older for "next", newer for "prev")
  // - prev: go back (newer for "next", older for "prev")
  if (direction === "prev") {
    // Paging to newer blocks
    return {
      blocks,
      next: firstNum > 1 ? String(firstNum - 1) : "",  // Go back to older blocks
      prev: lastNum < 20000100 ? String(lastNum + 1) : "",  // Continue to newer if more exist
    };
  }

  // Default: paging to older blocks (or initial load)
  return {
    blocks,
    next: lastNum > 1 ? String(lastNum - 1) : "",  // Continue to older blocks
    prev: cursor ? String(firstNum + 1) : "",  // Go back to newer blocks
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
