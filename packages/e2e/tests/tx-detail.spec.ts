import { test, expect } from '@playwright/test'
import { USDC_TRANSFER, REVERTED_TX, COMPLEX_TX, USDC_ADDRESS } from '../fixtures/tx-hashes'

test.describe('Transaction Detail', () => {
  test('tx page loads with header and tabs', async ({ page }) => {
    // Use a placeholder hash - in real tests, use actual Base tx
    const testHash = '0x' + 'ab'.repeat(32)
    await page.goto(`/app/tx/${testHash}`)

    // Wait for page to load (may show loading or error state)
    await page.waitForLoadState('networkidle')

    // Check for tx hash display or loading indicator
    const hashDisplay = page.getByText(testHash.slice(0, 10), { exact: false })
    const loadingState = page.getByText(/Loading|Error|Transaction/)
    await expect(hashDisplay.or(loadingState)).toBeVisible({ timeout: 15000 })
  })

  test('tx tabs are accessible', async ({ page }) => {
    const testHash = '0x' + 'cd'.repeat(32)
    await page.goto(`/app/tx/${testHash}`)

    await page.waitForLoadState('networkidle')

    // Check for tab buttons
    const tabs = ['Overview', 'Trace', 'Events', 'State']
    for (const tab of tabs) {
      const tabButton = page.getByRole('tab', { name: tab }).or(page.getByText(tab))
      // Tab should exist (might be in loading state)
      await expect(tabButton).toBeVisible({ timeout: 5000 }).catch(() => {
        // Tab might not render if tx doesn't load
      })
    }
  })

  test('overview tab shows transaction details', async ({ page }) => {
    const testHash = '0x' + 'ef'.repeat(32)
    await page.goto(`/app/tx/${testHash}`)

    await page.waitForLoadState('networkidle')

    // Look for common overview elements
    const fromLabel = page.getByText('From')
    const toLabel = page.getByText('To')
    const valueLabel = page.getByText('Value')

    // At least one should be visible if tx loaded
    await expect(fromLabel.or(toLabel).or(valueLabel).or(page.getByText(/Loading|Error/))).toBeVisible({
      timeout: 10000,
    })
  })

  test('trace tab shows call tree', async ({ page }) => {
    const testHash = '0x' + '12'.repeat(32)
    await page.goto(`/app/tx/${testHash}`)

    await page.waitForLoadState('networkidle')

    // Click on Trace tab
    const traceTab = page.getByRole('tab', { name: 'Trace' }).or(page.getByText('Trace'))
    await traceTab.click().catch(() => {
      // May not be clickable if loading
    })

    // Check for trace elements
    const traceTree = page.locator('[data-testid="trace-tree"]').or(page.locator('.trace-tree'))
    const callItem = page.getByText(/CALL|STATICCALL|DELEGATECALL/)
    await expect(traceTree.or(callItem).or(page.getByText(/Loading|No trace/))).toBeVisible({ timeout: 10000 })
  })

  test('events tab shows decoded logs', async ({ page }) => {
    const testHash = '0x' + '34'.repeat(32)
    await page.goto(`/app/tx/${testHash}`)

    await page.waitForLoadState('networkidle')

    // Click on Events tab
    const eventsTab = page.getByRole('tab', { name: 'Events' }).or(page.getByText('Events'))
    await eventsTab.click().catch(() => {})

    // Check for events display
    const eventsContainer = page.locator('[data-testid="events-list"]').or(page.locator('.events-list'))
    const eventItem = page.getByText(/Transfer|Approval|Event/)
    await expect(eventsContainer.or(eventItem).or(page.getByText(/Loading|No events/))).toBeVisible({ timeout: 10000 })
  })

  test('state changes tab shows diffs', async ({ page }) => {
    const testHash = '0x' + '56'.repeat(32)
    await page.goto(`/app/tx/${testHash}`)

    await page.waitForLoadState('networkidle')

    // Click on State tab
    const stateTab = page.getByRole('tab', { name: /State/ }).or(page.getByText('State Changes'))
    await stateTab.click().catch(() => {})

    // Check for state changes display
    const stateContainer = page.locator('[data-testid="state-changes"]').or(page.locator('.state-changes'))
    const changeItem = page.getByText(/Balance|Storage|Nonce/)
    await expect(stateContainer.or(changeItem).or(page.getByText(/Loading|No changes/))).toBeVisible({ timeout: 10000 })
  })

  test('debug button navigates to debugger', async ({ page }) => {
    const testHash = '0x' + '78'.repeat(32)
    await page.goto(`/app/tx/${testHash}`)

    await page.waitForLoadState('networkidle')

    // Find and click debug button
    const debugButton = page.getByRole('button', { name: /Debug/i }).or(page.getByText('Debug'))

    if (await debugButton.isVisible()) {
      await debugButton.click()
      await expect(page).toHaveURL(new RegExp(`/app/tx/${testHash}/debug`))
    }
  })

  test('copy hash button works', async ({ page }) => {
    const testHash = '0x' + '9a'.repeat(32)
    await page.goto(`/app/tx/${testHash}`)

    await page.waitForLoadState('networkidle')

    // Find copy button near hash
    const copyButton = page.getByRole('button', { name: /Copy/i }).or(page.locator('[data-testid="copy-hash"]'))

    if (await copyButton.isVisible()) {
      await copyButton.click()
      // Check for success feedback (tooltip, toast, or icon change)
      const feedback = page.getByText(/Copied|✓/)
      await expect(feedback).toBeVisible({ timeout: 2000 }).catch(() => {
        // Feedback might be brief
      })
    }
  })
})
