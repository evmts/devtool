import { describe, expect, it } from 'vitest'
import { toAddress, toHash } from '@devtool/shared'
import { buildLifecycleSteps, getEntryPointVersion, isLikelyUserOpHash } from '../lib/userop.js'

describe('userop utilities', () => {
  it('checks hash format heuristics', () => {
    // Valid 32-byte hashes should return true
    expect(isLikelyUserOpHash(toHash('0x' + 'aa'.repeat(32) as `0x${string}`))).toBe(true)
    expect(isLikelyUserOpHash(toHash('0x' + '12'.repeat(32) as `0x${string}`))).toBe(true)
  })

  it('builds lifecycle steps for pending userops', () => {
    const steps = buildLifecycleSteps({
      hash: toHash('0x' + '11'.repeat(32) as `0x${string}`),
      status: 'pending',
      sender: toAddress('0x1234567890abcdef1234567890abcdef12345678'),
      nonce: 1n,
      entryPoint: toAddress('0x0000000071727De22E5E9d8BAf0edAc6f37da032'),
    })
    expect(steps).toEqual([
      { name: 'Account Validation', status: 'pending' },
      { name: 'Execution', status: 'pending' },
    ])
  })

  it('builds lifecycle steps for executed userops with paymaster', () => {
    const steps = buildLifecycleSteps({
      hash: toHash('0x' + '22'.repeat(32) as `0x${string}`),
      status: 'included',
      sender: toAddress('0x1234567890abcdef1234567890abcdef12345678'),
      nonce: 2n,
      entryPoint: toAddress('0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789'),
      validationGasUsed: 100n,
      executionGasUsed: 200n,
      actualGasCost: 300n,
      success: true,
      paymaster: toAddress('0x0000000000000000000000000000000000000001'),
    })
    expect(steps).toEqual([
      { name: 'Account Validation', status: 'success', gasUsed: 100n },
      { name: 'Paymaster Validation', status: 'success' },
      { name: 'Execution', status: 'success', gasUsed: 200n, error: undefined },
      { name: 'Paymaster Post-Op', status: 'success' },
    ])
  })

  it('detects entrypoint versions', () => {
    expect(getEntryPointVersion(toAddress('0x5ff137d4b0fdcd49dca30c7cf57e578a026d2789'))).toBe('0.6')
    expect(getEntryPointVersion(toAddress('0x0000000071727de22e5e9d8baf0edac6f37da032'))).toBe('0.7')
    expect(getEntryPointVersion(toAddress('0x0000000000000000000000000000000000000000'))).toBe('unknown')
  })
})
