import { describe, expect, it } from 'vitest'
import {
  buildBlockByNumberQuery,
  buildBlocksQuery,
  buildIndexSupplyRequest,
  buildLogsQuery,
  buildTxByHashQuery,
  buildTxsQuery,
  buildUserOpQuery,
} from '../utils/indexsupply.js'
import { toAddress, toHash } from '../schemas/common.js'

describe('indexsupply query builders', () => {
  it('builds blocks list query', () => {
    const query = buildBlocksQuery({ limit: 5, cursor: 100, chainId: 8453 })
    expect(query).toMatchInlineSnapshot(`
      "SELECT num, hash, timestamp, gas_used, gas_limit, base_fee_per_gas, tx_count
      FROM blocks
      WHERE chain = 8453 AND num < 100
      ORDER BY num DESC
      LIMIT 5"
    `)
  })

  it('builds transactions list query with address and cursor', () => {
    const query = buildTxsQuery({
      limit: 10,
      address: toAddress('0x1234567890abcdef1234567890abcdef12345678'),
      cursor: { blockNum: 200, txIdx: 5 },
    })
    expect(query).toMatchInlineSnapshot(`
      "SELECT hash, block_num, tx_idx, "from", "to", value, gas, gas_price, input, nonce
      FROM txs
      WHERE chain = 8453 AND ("from" = '0x1234567890abcdef1234567890abcdef12345678' OR "to" = '0x1234567890abcdef1234567890abcdef12345678') AND (block_num < 200 OR (block_num = 200 AND tx_idx < 5))
      ORDER BY block_num DESC, tx_idx DESC
      LIMIT 10"
    `)
  })

  it('builds logs query with address and topics', () => {
    const query = buildLogsQuery({
      address: toAddress('0xabcdefabcdefabcdefabcdefabcdefabcdefabcd'),
      topics: [
        '0x' + '11'.repeat(32),
        null,
        '0x' + '22'.repeat(32),
      ],
      fromBlock: 10,
      toBlock: 20,
      limit: 50,
    })
    expect(query).toMatchInlineSnapshot(`
      "SELECT address, topic0, topic1, topic2, topic3, data, block_num, tx_idx, log_idx, tx_hash
      FROM logs
      WHERE chain = 8453
        AND block_num >= 10
        AND block_num <= 20
        AND address = '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd'
        AND topic0 = '0x1111111111111111111111111111111111111111111111111111111111111111'
        AND topic2 = '0x2222222222222222222222222222222222222222222222222222222222222222'
      ORDER BY block_num DESC, tx_idx DESC, log_idx DESC
      LIMIT 50"
    `)
  })

  it('builds user operation query with hash and sender', () => {
    const query = buildUserOpQuery({
      userOpHash: toHash('0x' + '33'.repeat(32) as `0x${string}`),
      sender: toAddress('0x1234567890abcdef1234567890abcdef12345678'),
      fromBlock: 100,
      toBlock: 110,
      limit: 25,
    })
    expect(query).toMatchInlineSnapshot(`
      "SELECT address, topic0, topic1, topic2, topic3, data, block_num, tx_idx, log_idx, tx_hash
      FROM logs
      WHERE chain = 8453
        AND (address = '0x5ff137d4b0fdcd49dca30c7cf57e578a026d2789' OR address = '0x0000000071727de22e5e9d8baf0edac6f37da032')
        AND topic0 = '0x49628fd1471006c1482da88028e9ce4dbb080b815c9b0344d39e5a8e6ec1419f'
        AND block_num >= 100
        AND block_num <= 110
        AND topic1 = '0x3333333333333333333333333333333333333333333333333333333333333333'
        AND topic2 = '0x0000000000000000000000001234567890abcdef1234567890abcdef12345678'
      ORDER BY block_num DESC, tx_idx DESC, log_idx DESC
      LIMIT 25"
    `)
  })

  it('builds single tx and block queries', () => {
    expect(
      buildTxByHashQuery({
        hash: toHash('0x' + '44'.repeat(32) as `0x${string}`),
        chainId: 8453,
      })
    ).toMatchInlineSnapshot(`
      "SELECT hash, block_num, tx_idx, "from", "to", value, gas, gas_price, input, nonce
      FROM txs
      WHERE chain = 8453
        AND hash = '0x4444444444444444444444444444444444444444444444444444444444444444'
      LIMIT 1"
    `)

    expect(
      buildBlockByNumberQuery({
        blockNumber: 123,
        chainId: 8453,
      })
    ).toMatchInlineSnapshot(`
      "SELECT num, hash, parent_hash, timestamp, gas_used, gas_limit, base_fee_per_gas, tx_count, miner
      FROM blocks
      WHERE chain = 8453
        AND num = 123
      LIMIT 1"
    `)
  })

  it('builds IndexSupply request payloads', () => {
    const payload = buildIndexSupplyRequest('api-key', 'SELECT 1', ['sig1', 'sig2'])
    expect(payload).toMatchInlineSnapshot(`
      {
        "api-key": "api-key",
        "query": "SELECT 1",
        "signatures": [
          "sig1",
          "sig2",
        ],
      }
    `)
  })
})
