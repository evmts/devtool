import { describe, expect, it } from 'vitest'
import { asBlockNumber, toAddress } from '@devtool/shared'
import {
  WriteSetBuilder,
  emptyWriteSet,
  extractAddressesFromTrace,
  extractWriteSet,
  mergeWriteSets,
  type StateDiff,
} from '../write-set.js'

describe('write-set', () => {
  const addr1 = toAddress('0x0000000000000000000000000000000000000001')
  const addr2 = toAddress('0x0000000000000000000000000000000000000002')
  const addr3 = toAddress('0x0000000000000000000000000000000000000003')

  it('extracts write-set from state diff changes', () => {
    const stateDiff: StateDiff = new Map([
      [
        addr1,
        {
          balance: { from: 0n, to: 1n },
        },
      ],
      [
        addr2,
        {
          storage: new Map([
            ['0x00' as `0x${string}`, { from: '0x0' as `0x${string}`, to: '0x0' as `0x${string}` }],
          ]),
        },
      ],
      [
        addr3,
        {
          storage: new Map([
            ['0x01' as `0x${string}`, { from: '0x0' as `0x${string}`, to: '0x1' as `0x${string}` }],
          ]),
        },
      ],
    ])

    const writeSet = extractWriteSet(100, stateDiff)
    expect(writeSet.block).toBe(100)
    expect(writeSet.addresses).toEqual([addr1, addr3])
  })

  it('extracts addresses from traces', () => {
    const set = new Set([addr2, addr1])
    const writeSet = extractAddressesFromTrace(10, set)
    expect(writeSet.addresses).toEqual([addr2, addr1])
  })

  it('merges write-sets and de-duplicates', () => {
    const merged = mergeWriteSets([
      { block: asBlockNumber(1), addresses: [addr1, addr2] },
      { block: asBlockNumber(1), addresses: [addr2, addr3] },
    ])
    expect(merged.addresses).toEqual([addr1, addr2, addr3])
  })

  it('throws when merging different blocks', () => {
    expect(() => mergeWriteSets([
      { block: asBlockNumber(1), addresses: [addr1] },
      { block: asBlockNumber(2), addresses: [addr2] },
    ])).toThrow('Cannot merge write-sets from different blocks')
  })

  it('builds write-sets incrementally', () => {
    const builder = new WriteSetBuilder(7)
    builder.addAddress(addr1)
    builder.addAddress(addr1)
    builder.addAddresses([addr2, addr3])
    expect(builder.isEmpty).toBe(false)
    expect(builder.size).toBe(3)
    expect(builder.build()).toEqual({
      block: 7,
      addresses: [addr1, addr2, addr3],
    })
  })

  it('returns empty write-set for block', () => {
    expect(emptyWriteSet(0)).toEqual({ block: 0, addresses: [] })
  })
})
