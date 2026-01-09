import type { APIContext } from "astro";
import { z } from "zod";

import { BLOCK_CACHE_HEADER_TTL } from "~/lib/cache";
import { fetchBlocks } from "~/lib/client";
import { toBigInt } from "~/lib/utils";
import { getDb } from "~/services/db";
import { runTask } from "~/services/queue";

const blocksBody = z.object({
  cursor: z.string().optional(),
  direction: z.enum(["next", "prev"]).optional(),
});

export async function GET(context: APIContext) {
  const search = new URL(context.request.url).searchParams;
  const parsed = blocksBody.safeParse({
    cursor: search.get("cursor") || undefined,
    direction: search.get("direction") || undefined,
  });

  if (!parsed.success) {
    return new Response(
      JSON.stringify({ error: "Invalid parameters", details: parsed.error.flatten() }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  const { cursor, direction } = parsed.data;
  const cursorBigInt = cursor ? toBigInt(cursor) : undefined;

  const db = getDb(context.locals.runtime.env.DB);
  const { blocks, next, prev } = await fetchBlocks(db, {
    cursor: cursorBigInt,
    direction,
  });

  // Only sync when paginating forward with a valid cursor
  if (cursor && direction === "next") {
    await runTask("sync", {
      env: context.locals.runtime.env,
      payload: {
        syncUpTo: cursorBigInt,
      },
    });
  }

  return new Response(
    JSON.stringify({
      blocks,
      next,
      prev,
    }),
    {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": `public, max-age=${BLOCK_CACHE_HEADER_TTL}`,
      },
    },
  );
}