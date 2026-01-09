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
  const db = getDb(context.locals.runtime.env.DB);
  const search = new URL(context.request.url).searchParams;
  const { cursor, direction } = blocksBody.parse({
    cursor: search.get("cursor") || undefined,
    direction: search.get("direction") || undefined,
  });

  const { blocks, next, prev } = await fetchBlocks(db, {
    cursor: toBigInt(cursor),
    direction,
  });

  // TODO(Wilson): Run this in a background task.
  await runTask("sync", {
    env: context.locals.runtime.env,
    payload: {
      syncUpTo: toBigInt(cursor),
    },
  });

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