import type { APIContext } from 'astro'
import { buildTxsQuery } from '@devtool/shared'
import { getIndexSupplyApiKey, mapIndexSupplyRows, queryIndexSupply } from '@/lib/indexsupply'

const DEFAULT_LIMIT = 10
const MAX_LIMIT = 100

export async function GET(context: APIContext) {
  const search = new URL(context.request.url).searchParams

  const limitParam = search.get('limit')
  const blockParam = search.get('block')
  const cursorBlockParam = search.get('cursor_block')
  const cursorIdxParam = search.get('cursor_idx')

  const parsedLimit = limitParam ? Number.parseInt(limitParam, 10) : DEFAULT_LIMIT
  if (!Number.isFinite(parsedLimit) || parsedLimit < 1) {
    return new Response(JSON.stringify({ error: 'Invalid limit parameter' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }
  const limit = Math.min(parsedLimit, MAX_LIMIT)

  const parsedBlock = blockParam ? Number.parseInt(blockParam, 10) : undefined
  if (blockParam && (parsedBlock === undefined || !Number.isFinite(parsedBlock) || parsedBlock < 0)) {
    return new Response(JSON.stringify({ error: 'Invalid block parameter' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const cursorBlock = cursorBlockParam ? Number.parseInt(cursorBlockParam, 10) : undefined
  const cursorIdx = cursorIdxParam ? Number.parseInt(cursorIdxParam, 10) : undefined

  // Validate cursor params if provided
  if (cursorBlockParam && (cursorBlock === undefined || !Number.isFinite(cursorBlock) || cursorBlock < 0)) {
    return new Response(JSON.stringify({ error: 'Invalid cursor_block parameter' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }
  if (cursorIdxParam && (cursorIdx === undefined || !Number.isFinite(cursorIdx) || cursorIdx < 0)) {
    return new Response(JSON.stringify({ error: 'Invalid cursor_idx parameter' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const cursor = cursorBlock !== undefined && cursorIdx !== undefined
    ? { blockNum: cursorBlock, txIdx: cursorIdx }
    : undefined

  const apiKey = getIndexSupplyApiKey(context.locals)
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'IndexSupply API key not configured' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const query = buildTxsQuery({
    limit,
    blockNumber: parsedBlock,
    cursor,
  })

  try {
    const response = await queryIndexSupply({ apiKey, query })
    const rows = mapIndexSupplyRows<{
      hash: string
      block_num: string | number
      tx_idx: string | number
      from: string
      to: string | null
      value: string | number
      gas: string | number
      gas_price: string | number
      input: string
      nonce: string | number
    }>(response)

    const txs = rows.map((row) => ({
      hash: row.hash,
      block_num: Number(row.block_num),
      tx_idx: Number(row.tx_idx),
      from: row.from,
      to: row.to,
      value: String(row.value),
      gas: String(row.gas),
      gas_price: String(row.gas_price),
      input: row.input,
      nonce: Number(row.nonce),
    }))

    return new Response(JSON.stringify(txs), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=2',
      },
    })
  } catch (err) {
    console.error('Failed to fetch transactions from IndexSupply:', err)
    return new Response(JSON.stringify({ error: 'Failed to fetch transactions' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
