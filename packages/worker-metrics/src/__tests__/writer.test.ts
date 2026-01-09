import { describe, expect, it } from 'vitest'
import { writeEvents } from '../writer.js'

describe('metrics writer', () => {
  it('maps events to analytics datapoints', () => {
    const calls: Array<{ blobs?: string[]; doubles?: number[]; indexes?: string[] }> = []
    const dataset = {
      writeDataPoint: (event: { blobs?: string[]; doubles?: number[]; indexes?: string[] }) => {
        calls.push(event)
      },
    }

    writeEvents(dataset, [
      {
        event: 'page_view',
        ts: 1700000000000,
        sessionId: '123e4567-e89b-42d3-a456-426614174000',
        path: '/app',
        props: { ref: 'test' },
      },
      {
        event: 'simulate_run',
        ts: 1700000001000,
        sessionId: '123e4567-e89b-42d3-a456-426614174001',
        path: '/simulate',
      },
    ])

    expect(calls).toMatchInlineSnapshot(`
      [
        {
          "blobs": [
            "page_view",
            "/app",
            "{"ref":"test"}",
          ],
          "doubles": [
            1700000000000,
          ],
          "indexes": [
            "123e4567-e89b-42d3-a456-426614174000",
          ],
        },
        {
          "blobs": [
            "simulate_run",
            "/simulate",
            "",
          ],
          "doubles": [
            1700000001000,
          ],
          "indexes": [
            "123e4567-e89b-42d3-a456-426614174001",
          ],
        },
      ]
    `)
  })
})
