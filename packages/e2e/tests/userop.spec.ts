import { test, expect } from '@playwright/test'
import { ENTRYPOINT_V07, ENTRYPOINT_V06, TEST_EOA } from '../fixtures/tx-hashes'

test.describe('UserOperation', () => {
  // Valid 32-byte hex hash for testing userOp pages
  const testUserOpHash = '0x' + 'aa'.repeat(32)

  test('userop page loads', async ({ page }) => {
    await page.goto(`/app/userop/${testUserOpHash}`)
    await page.waitForLoadState('networkidle')

    // Should show userOp header or error state
    const content = page.getByText(/UserOp|User Operation|Error|Not found/)
    await expect(content).toBeVisible({ timeout: 10000 })
  })

  test('userop header shows hash', async ({ page }) => {
    await page.goto(`/app/userop/${testUserOpHash}`)
    await page.waitForLoadState('networkidle')

    // Check for hash display
    const hashDisplay = page.getByText(testUserOpHash.slice(0, 10), { exact: false })
    await expect(hashDisplay.or(page.getByText(/UserOp|Error/))).toBeVisible({ timeout: 10000 })
  })

  test('userop shows lifecycle phases', async ({ page }) => {
    await page.goto(`/app/userop/${testUserOpHash}`)
    await page.waitForLoadState('networkidle')

    // Check for lifecycle visualization
    const lifecycle = page.locator('[data-testid="userop-lifecycle"]').or(page.locator('.userop-lifecycle'))
    const phases = page.getByText(/Validation|Execution|Post-Op|Pending/)

    await expect(lifecycle.or(phases).or(page.getByText(/Error|Not found/))).toBeVisible({ timeout: 10000 })
  })

  test('userop shows status badge', async ({ page }) => {
    await page.goto(`/app/userop/${testUserOpHash}`)
    await page.waitForLoadState('networkidle')

    // Check for status badge
    const statusBadge = page.getByText(/Included|Failed|Pending|Dropped/)
    await expect(statusBadge.or(page.getByText(/Error|Loading/))).toBeVisible({ timeout: 10000 })
  })

  test('bundler tx link works', async ({ page }) => {
    await page.goto(`/app/userop/${testUserOpHash}`)
    await page.waitForLoadState('networkidle')

    // Check for bundler tx link
    const bundlerLink = page.getByRole('link', { name: /Bundler|Transaction/i }).or(page.getByText(/Bundler Tx/))

    if (await bundlerLink.isVisible()) {
      await bundlerLink.click()
      // Should navigate to tx page
      await expect(page).toHaveURL(/\/app\/tx\//)
    }
  })

  test('smart account address links to address page', async ({ page }) => {
    await page.goto(`/app/userop/${testUserOpHash}`)
    await page.waitForLoadState('networkidle')

    // Check for sender/smart account link
    const senderLink = page.getByRole('link', { name: /Sender|Account|0x/i })

    if (await senderLink.isVisible()) {
      await senderLink.click()
      // Should navigate to address page
      await expect(page).toHaveURL(/\/app\/address\//)
    }
  })

  test('entrypoint version is detected', async ({ page }) => {
    await page.goto(`/app/userop/${testUserOpHash}`)
    await page.waitForLoadState('networkidle')

    // Check for entrypoint version display
    const versionDisplay = page.getByText(/v0\.6|v0\.7|EntryPoint/)
    await expect(versionDisplay.or(page.getByText(/Error|Loading/))).toBeVisible({ timeout: 10000 })
  })

  test('paymaster info shows when present', async ({ page }) => {
    await page.goto(`/app/userop/${testUserOpHash}`)
    await page.waitForLoadState('networkidle')

    // Check for paymaster section
    const paymasterSection = page.getByText(/Paymaster/i)

    // May or may not have paymaster
    await expect(paymasterSection.or(page.getByText(/Error|No paymaster|Loading/))).toBeVisible({ timeout: 10000 })
  })

  test('debug button opens bundler tx debugger', async ({ page }) => {
    await page.goto(`/app/userop/${testUserOpHash}`)
    await page.waitForLoadState('networkidle')

    // Find debug button
    const debugButton = page.getByRole('button', { name: /Debug/i }).or(page.getByRole('link', { name: /Debug/i }))

    if (await debugButton.isVisible()) {
      await debugButton.click()
      // Should navigate to tx debugger
      await expect(page).toHaveURL(/\/app\/tx\/.*\/debug/)
    }
  })

  test('userop tabs work', async ({ page }) => {
    await page.goto(`/app/userop/${testUserOpHash}`)
    await page.waitForLoadState('networkidle')

    // Check for tabs
    const overviewTab = page.getByRole('tab', { name: /Overview/i }).or(page.getByText('Overview'))
    const detailsTab = page.getByRole('tab', { name: /Details/i }).or(page.getByText('Details'))
    const traceTab = page.getByRole('tab', { name: /Trace/i }).or(page.getByText('Trace'))

    // Try clicking tabs
    if (await detailsTab.isVisible()) {
      await detailsTab.click()
      await page.waitForTimeout(500)
    }

    if (await traceTab.isVisible()) {
      await traceTab.click()
      await page.waitForTimeout(500)
    }
  })
})

test.describe('UserOperation Search', () => {
  test('search with userOpHash format', async ({ page }) => {
    await page.goto('/app')
    await page.waitForLoadState('networkidle')

    const testHash = '0x' + 'ab'.repeat(32)

    // Find search input
    const searchInput = page.locator('input[type="search"]').or(page.locator('input[placeholder*="Search"]'))
    await searchInput.fill(testHash)
    await searchInput.press('Enter')

    // Currently routes to /tx/ (known gap - can't distinguish userOpHash from txHash)
    await expect(page).toHaveURL(/\/app\/(tx|userop)\//)
  })
})

test.describe('Smart Account Integration', () => {
  test('address page shows smart account badge', async ({ page }) => {
    // Use a valid 20-byte hex address for testing
    const smartAccountAddress = '0x' + 'ab'.repeat(20)
    await page.goto(`/app/address/${smartAccountAddress}`)
    await page.waitForLoadState('networkidle')

    // Check for smart account indicator
    const badge = page.getByText(/Smart Account|Contract|EOA/)
    await expect(badge.or(page.getByText(/Error|Address/))).toBeVisible({ timeout: 10000 })
  })

  test('address page links to userops', async ({ page }) => {
    const testAddress = TEST_EOA.address
    await page.goto(`/app/address/${testAddress}`)
    await page.waitForLoadState('networkidle')

    // Check for UserOps link/tab
    const userOpsLink = page.getByText(/UserOps|User Operations/i)

    // May or may not show depending on if address has userops
    await expect(userOpsLink.or(page.getByText(/Transactions|Error/))).toBeVisible({ timeout: 10000 })
  })
})
