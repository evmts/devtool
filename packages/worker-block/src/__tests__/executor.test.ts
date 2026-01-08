import { describe, expect, it } from 'vitest'
import type { Hex, RpcTransaction } from '@devtool/shared'
import { executeBlock, computeContractAddress, computeCreate2Address } from '../executor.js'
import type { BlockWithTxs } from '../alchemy.js'

describe('executor', () => {
  const addr1 = '0x0000000000000000000000000000000000000001' as Hex
  const addr2 = '0x0000000000000000000000000000000000000002' as Hex
  const addr3 = '0x0000000000000000000000000000000000000003' as Hex
  const addr4 = '0x0000000000000000000000000000000000000004' as Hex

  const baseTx: Omit<RpcTransaction, 'hash' | 'from' | 'to'> = {
    nonce: '0x00' as Hex,
    blockHash: null,
    blockNumber: null,
    transactionIndex: null,
    value: '0x00' as Hex,
    gas: '0x5208' as Hex,
    input: '0x' as Hex,
    v: '0x1b' as Hex,
    r: '0x' + '00'.repeat(32) as Hex,
    s: '0x' + '00'.repeat(32) as Hex,
  }

  it('collects write-set addresses from transactions', async () => {
    const txs: RpcTransaction[] = [
      {
        ...baseTx,
        hash: ('0x' + '11'.repeat(32)) as Hex,
        from: addr1,
        to: addr2,
        accessList: [{ address: addr3, storageKeys: [] }],
      },
      {
        ...baseTx,
        hash: ('0x' + '22'.repeat(32)) as Hex,
        from: addr4,
        to: null,
        input: '0xdeadbeef' as Hex,
      },
    ]

    const block: BlockWithTxs = {
      number: 123,
      hash: ('0x' + 'aa'.repeat(32)) as Hex,
      parentHash: ('0x' + 'bb'.repeat(32)) as Hex,
      timestamp: 0,
      gasUsed: 0n,
      gasLimit: 0n,
      transactions: txs,
    }

    const result = await executeBlock({ rpcUrl: 'https://example.com/rpc' }, block)
    expect(result.txCount).toBe(2)
    expect(result.errors).toEqual([])
    expect(result.writeSet.addresses).toEqual([addr1, addr2, addr3, addr4])
  })

  it('exposes placeholder contract address helpers', () => {
    expect(() => computeContractAddress(addr1, 0n)).toThrow('computeContractAddress not implemented')
    expect(() =>
      computeCreate2Address(addr1, '0x00' as Hex, '0x00' as Hex)
    ).toThrow('computeCreate2Address not implemented')
  })
})
