import type { APIContext } from "astro";

// Mock data for dev mode when D1 isn't available
function getMockBlocks() {
  const now = Math.floor(Date.now() / 1000);
  const blocks = [];
  for (let i = 0; i < 10; i++) {
    blocks.push({
      num: 20000000 - i,
      hash: `0x${(i + 1).toString(16).padStart(64, 'a')}`,
      timestamp: now - i * 2,
      gas_used: "15000000",
      gas_limit: "30000000",
      base_fee_per_gas: "1000000000",
      tx_count: 100 + i,
      parent_hash: `0x${i.toString(16).padStart(64, 'b')}`,
      miner: "0x4200000000000000000000000000000000000011",
    });
  }
  return { blocks, next: "19999990", prev: "" };
}

export async function GET(context: APIContext) {
  const search = new URL(context.request.url).searchParams;
  const cursor = search.get("cursor") || undefined;
  const dirParam = search.get("direction") || undefined;

  // Validate direction param if provided
  if (dirParam && dirParam !== "next" && dirParam !== "prev") {
    return new Response(JSON.stringify({ error: "Invalid direction. Must be 'next' or 'prev'" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  const direction = dirParam as "next" | "prev" | undefined;

  // Check if D1 is available
  const runtime = context.locals.runtime as { env?: { DB?: unknown } } | undefined;
  const hasD1 = !!runtime?.env?.DB;

  let responseData;

  if (!hasD1) {
    // Return mock data in dev mode
    responseData = getMockBlocks();
  } else {
    // Production path with real D1
    try {
      const { BLOCK_CACHE_HEADER_TTL } = await import("~/lib/cache");
      const { fetchBlocks } = await import("~/lib/client");
      const { toBigInt } = await import("~/lib/utils");
      const { getDb } = await import("~/services/db");
      const { runTask } = await import("~/services/queue");

      const db = getDb(runtime.env.DB);
      const cursorBigInt = cursor ? toBigInt(cursor) : undefined;
      const { blocks, next, prev } = await fetchBlocks(db, {
        cursor: cursorBigInt,
        direction,
      });

      // Only sync when paginating forward with a valid cursor
      if (cursor && direction === "next") {
        await runTask("sync", {
          env: runtime.env,
          payload: {
            syncUpTo: cursorBigInt,
          },
        });
      }

      responseData = { blocks, next, prev };
    } catch (err) {
      // Fallback to mock data on error
      console.error("Failed to fetch blocks from D1:", err);
      responseData = getMockBlocks();
    }
  }

  return new Response(JSON.stringify(responseData), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=2",
    },
  });
}