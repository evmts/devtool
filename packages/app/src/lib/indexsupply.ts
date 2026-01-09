import { buildIndexSupplyRequest } from '@devtool/shared'

const INDEX_SUPPLY_URL = 'https://api.indexsupply.net/v2/query'

export type IndexSupplyColumn = {
  name: string
  type: string
}

export type IndexSupplyResponse = {
  cursor: string
  columns: IndexSupplyColumn[]
  rows: unknown[][]
}

export function getIndexSupplyApiKey(locals: unknown): string | null {
  const runtime = (locals as { runtime?: { env?: { INDEX_SUPPLY_API_KEY?: string } } } | undefined)?.runtime
  return runtime?.env?.INDEX_SUPPLY_API_KEY || import.meta.env.INDEX_SUPPLY_API_KEY || null
}

export async function queryIndexSupply(params: {
  apiKey: string
  query: string
  signatures?: string[]
  cursor?: string
}): Promise<IndexSupplyResponse> {
  const { apiKey, query, signatures, cursor } = params

  const body = JSON.stringify([
    buildIndexSupplyRequest(query, signatures, cursor),
  ])

  const res = await fetch(`${INDEX_SUPPLY_URL}?api-key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`IndexSupply request failed: ${res.status} ${text}`)
  }

  const payload = (await res.json()) as IndexSupplyResponse[]
  if (!Array.isArray(payload) || payload.length === 0) {
    throw new Error('IndexSupply response missing payload')
  }

  return payload[0] as IndexSupplyResponse
}

export function mapIndexSupplyRows<T extends Record<string, unknown>>(
  response: IndexSupplyResponse
): T[] {
  const { columns, rows } = response
  return rows.map((row) => {
    const entry: Record<string, unknown> = {}
    columns.forEach((column, index) => {
      entry[column.name] = row[index]
    })
    return entry as T
  })
}
