import { describe, expect, it } from 'vitest'
import { parseAndValidate, validateBatch } from '../events.js'

describe('metrics events', () => {
  const validEvent = {
    event: 'page_view',
    ts: 1700000000000,
    sessionId: '123e4567-e89b-42d3-a456-426614174000',
    path: '/app',
    props: { feature: 'test', count: 2 },
  }

  it('validates event batches', () => {
    expect(validateBatch({})).toMatchInlineSnapshot(`
      {
        "error": "events must be array",
        "valid": false,
      }
    `)

    expect(validateBatch({ events: [] })).toMatchInlineSnapshot(`
      {
        "error": "events array empty",
        "valid": false,
      }
    `)

    expect(validateBatch({ events: [validEvent] })).toEqual({
      valid: true,
      events: [validEvent],
    })
  })

  it('parses and validates request payloads', async () => {
    const request = new Request('https://example.com/m', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ events: [validEvent] }),
    })

    const result = await parseAndValidate(request)
    expect(result).toEqual({ valid: true, events: [validEvent] })
  })

  it('rejects invalid content types', async () => {
    const request = new Request('https://example.com/m', {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: 'invalid',
    })
    expect(await parseAndValidate(request)).toMatchInlineSnapshot(`
      {
        "error": "content-type must be application/json",
        "valid": false,
      }
    `)
  })
})
