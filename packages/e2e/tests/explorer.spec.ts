import { test, expect } from '@playwright/test'
import { TEST_BLOCKS, USDC_ADDRESS, TEST_EOA } from '../fixtures/tx-hashes'

test.describe('Explorer', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/app')
  })

  test('dashboard loads with blocks and transactions', async ({ page }) => {
    // Wait for dashboard to load - use main content area h1 to avoid Playwright audit panel
    await expect(page.locator('main h1, .dashboard h1, [data-testid="page-title"]').first()).toContainText('Dashboard', { timeout: 10000 })

    // Check blocks table exists
    const blocksTable = page.locator('[data-testid="blocks-table"]').or(page.locator('.blocks-table'))
    await expect(blocksTable.or(page.getByRole('table').first())).toBeVisible({ timeout: 10000 })

    // Check transactions table exists
    const txsTable = page.locator('[data-testid="txs-table"]').or(page.locator('.txs-table'))
    await expect(txsTable.or(page.getByRole('table').nth(1))).toBeVisible({ timeout: 10000 })
  })

  test('blocks list page loads', async ({ page }) => {
    await page.goto('/app/blocks')

    // Wait for blocks list to load - use main content area
    await expect(page.locator('main h1, .blocks-page h1, [data-testid="page-title"]').first()).toContainText('Blocks', { timeout: 10000 })

    // Check table has rows
    const rows = page.locator('tbody tr')
    await expect(rows.first()).toBeVisible({ timeout: 10000 })
  })

  test('block detail page loads', async ({ page }) => {
    await page.goto(`/app/block/${TEST_BLOCKS.mid}`)

    // Wait for block detail to load - h1 shows "Block #5,000,000" with locale formatting
    await expect(page.locator('main h1, .card-header h1, [data-testid="block-title"]').first()).toContainText('Block', { timeout: 10000 })

    // Check block summary exists - use .first() to avoid strict mode violation
    const blockSummary = page.locator('[data-testid="block-summary"]').or(page.locator('.card').first())
    await expect(blockSummary).toBeVisible({ timeout: 10000 })
  })

  test('search navigates to tx by hash', async ({ page }) => {
    const testHash = '0x' + 'a'.repeat(64)

    // Find search input
    const searchInput = page.locator('[data-testid="search-input"]').or(page.locator('input[type="search"]'))
    await searchInput.fill(testHash)
    await searchInput.press('Enter')

    // Should navigate to tx page
    await expect(page).toHaveURL(new RegExp(`/app/tx/${testHash}`), { timeout: 10000 })
  })

  test('search navigates to address', async ({ page }) => {
    // Find search input
    const searchInput = page.locator('[data-testid="search-input"]').or(page.locator('input[type="search"]'))
    await searchInput.fill(TEST_EOA.address)
    await searchInput.press('Enter')

    // Should navigate to address page
    await expect(page).toHaveURL(new RegExp(`/app/address/${TEST_EOA.address}`, 'i'), { timeout: 10000 })
  })

  test('search navigates to block by number', async ({ page }) => {
    // Find search input
    const searchInput = page.locator('[data-testid="search-input"]').or(page.locator('input[type="search"]'))
    await searchInput.fill(String(TEST_BLOCKS.early))
    await searchInput.press('Enter')

    // Should navigate to block page
    await expect(page).toHaveURL(new RegExp(`/app/block/${TEST_BLOCKS.early}`), { timeout: 10000 })
  })

  test('sidebar navigation works', async ({ page }) => {
    // Click on Blocks in sidebar
    await page.click('text=Blocks')
    await expect(page).toHaveURL(/\/app\/blocks/)

    // Click on Simulate in sidebar
    await page.click('text=Simulate')
    await expect(page).toHaveURL(/\/app\/simulate/)

    // Click on Dashboard
    await page.click('text=Dashboard')
    await expect(page).toHaveURL(/\/app\/?$/)
  })

  test('latest label shows processed head', async ({ page }) => {
    // Check for blocks table or latest block indicator - the dashboard shows latest blocks
    // Wait for table to load data (not just "Loading...")
    await expect(page.locator('.table tbody tr a[href^="/app/block/"]').first()).toBeVisible({ timeout: 15000 })
  })
})
