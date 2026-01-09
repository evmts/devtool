import type { APIContext } from 'astro'
import { BASE_CHAIN_ID, buildBlocksQuery } from '@devtool/shared'
import { getIndexSupplyApiKey, mapIndexSupplyRows, queryIndexSupply } from '@/lib/indexsupply'

const DEFAULT_LIMIT = 25
const MAX_LIMIT = 100

type CursorDirection = 'before' | 'after' | 'none'

function parseCursor(raw: string | null): { direction: CursorDirection; value?: number } | { error: string } {
  if (!raw) return { direction: 'none' }
  const match = raw.match(/^(before|after):(\d+)$/)
  if (!match?.[1] || !match[2]) {
    return { error: 'Invalid cursor format' }
  }
  const value = Number.parseInt(match[2], 10)
  if (!Number.isFinite(value) || value < 0) {
    return { error: 'Invalid cursor value' }
  }
  return { direction: match[1] as CursorDirection, value }
}

function buildBlocksAfterQuery(limit: number, cursor: number): string {
  return `SELECT num, hash, timestamp, gas_used, gas_limit, tx_count
FROM blocks
WHERE chain = ${BASE_CHAIN_ID} AND num > ${cursor}
ORDER BY num DESC
LIMIT ${limit}`
}

export async function GET(context: APIContext) {
  const search = new URL(context.request.url).searchParams
  const rawCursor = search.get('cursor')
  const limitParam = search.get('limit')

  const parsedCursor = parseCursor(rawCursor)
  if ('error' in parsedCursor) {
    return new Response(JSON.stringify({ error: parsedCursor.error }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const parsedLimit = limitParam ? Number.parseInt(limitParam, 10) : DEFAULT_LIMIT
  const limit = Number.isFinite(parsedLimit)
    ? Math.min(Math.max(parsedLimit, 1), MAX_LIMIT)
    : DEFAULT_LIMIT

  const apiKey = getIndexSupplyApiKey(context.locals)
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'IndexSupply API key not configured' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const query = parsedCursor.direction === 'after' && parsedCursor.value !== undefined
    ? buildBlocksAfterQuery(limit, parsedCursor.value)
    : buildBlocksQuery({
        limit,
        cursor: parsedCursor.direction === 'before' ? parsedCursor.value : undefined,
      })

  try {
    const response = await queryIndexSupply({
      apiKey,
      query,
    })

    const rows = mapIndexSupplyRows<{
      num: string | number
      hash: string
      timestamp: string | number
      gas_used: string | number
      gas_limit: string | number
      tx_count: string | number
    }>(response)

    const blocks = rows.map((row) => ({
      num: Number(row.num),
      hash: row.hash,
      timestamp: Number(row.timestamp),
      gas_used: String(row.gas_used),
      gas_limit: String(row.gas_limit),
      tx_count: Number(row.tx_count),
    }))

    const highest = blocks[0]?.num
    const lowest = blocks[blocks.length - 1]?.num

    const next = blocks.length === limit && lowest !== undefined ? `before:${lowest}` : undefined
    const prev = parsedCursor.direction === 'before' && highest !== undefined ? `after:${highest}` : undefined

    return new Response(
      JSON.stringify({
        blocks,
        next,
        prev,
      }),
      {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=2',
        },
      }
    )
  } catch (err) {
    console.error('Failed to fetch blocks from IndexSupply:', err)
    return new Response(JSON.stringify({ error: 'Failed to fetch blocks' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
