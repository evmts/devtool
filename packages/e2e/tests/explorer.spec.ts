import { test, expect } from '@playwright/test'
import { TEST_BLOCKS, USDC_ADDRESS, TEST_EOA } from '../fixtures/tx-hashes'

test.describe('Explorer', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/app')
  })

  test('dashboard loads with blocks and transactions', async ({ page }) => {
    // Wait for dashboard to load
    await expect(page.locator('h1')).toContainText('Dashboard')

    // Check blocks table exists
    const blocksTable = page.locator('[data-testid="blocks-table"]').or(page.locator('.blocks-table'))
    await expect(blocksTable.or(page.getByRole('table').first())).toBeVisible({ timeout: 10000 })

    // Check transactions table exists
    const txsTable = page.locator('[data-testid="txs-table"]').or(page.locator('.txs-table'))
    await expect(txsTable.or(page.getByRole('table').nth(1))).toBeVisible({ timeout: 10000 })
  })

  test('blocks list page loads', async ({ page }) => {
    await page.goto('/app/blocks')

    // Wait for blocks list to load
    await expect(page.locator('h1')).toContainText('Blocks')

    // Check table has rows
    const rows = page.locator('tbody tr')
    await expect(rows.first()).toBeVisible({ timeout: 10000 })
  })

  test('block detail page loads', async ({ page }) => {
    await page.goto(`/app/block/${TEST_BLOCKS.mid}`)

    // Wait for block detail to load
    await expect(page.locator('h1')).toContainText(`Block ${TEST_BLOCKS.mid}`)

    // Check block summary exists
    const blockSummary = page.locator('[data-testid="block-summary"]').or(page.locator('.block-summary'))
    await expect(blockSummary.or(page.getByText('Block Hash'))).toBeVisible({ timeout: 10000 })
  })

  test('search navigates to tx by hash', async ({ page }) => {
    const testHash = '0x' + 'a'.repeat(64)

    // Find search input
    const searchInput = page.locator('input[type="search"]').or(page.locator('input[placeholder*="Search"]'))
    await searchInput.fill(testHash)
    await searchInput.press('Enter')

    // Should navigate to tx page
    await expect(page).toHaveURL(new RegExp(`/app/tx/${testHash}`))
  })

  test('search navigates to address', async ({ page }) => {
    // Find search input
    const searchInput = page.locator('input[type="search"]').or(page.locator('input[placeholder*="Search"]'))
    await searchInput.fill(TEST_EOA.address)
    await searchInput.press('Enter')

    // Should navigate to address page
    await expect(page).toHaveURL(new RegExp(`/app/address/${TEST_EOA.address}`, 'i'))
  })

  test('search navigates to block by number', async ({ page }) => {
    // Find search input
    const searchInput = page.locator('input[type="search"]').or(page.locator('input[placeholder*="Search"]'))
    await searchInput.fill(String(TEST_BLOCKS.early))
    await searchInput.press('Enter')

    // Should navigate to block page
    await expect(page).toHaveURL(new RegExp(`/app/block/${TEST_BLOCKS.early}`))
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
    // Check for "Latest" or block number indicator
    const latestIndicator = page.locator('[data-testid="latest-block"]').or(page.getByText(/Latest|Block #/))
    await expect(latestIndicator).toBeVisible({ timeout: 10000 })
  })
})
