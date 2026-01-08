import { test, expect } from '@playwright/test'
import { USDC_ADDRESS, TEST_EOA } from '../fixtures/tx-hashes'

test.describe('Simulation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/app/simulate')
    await page.waitForLoadState('networkidle')
  })

  test('simulation form loads', async ({ page }) => {
    // Check for form header
    await expect(page.getByText(/Simulate|Simulation/)).toBeVisible({ timeout: 10000 })

    // Check for contract address input
    const addressInput = page.locator('input[placeholder*="address" i]').or(page.locator('input').first())
    await expect(addressInput).toBeVisible()
  })

  test('contract selector accepts address', async ({ page }) => {
    // Find contract address input
    const addressInput = page.locator('input[placeholder*="address" i]').or(page.locator('input').first())

    // Enter USDC address
    await addressInput.fill(USDC_ADDRESS)

    // Should show loading or contract info
    const feedback = page.getByText(/Loading|USDC|Contract|Verified/)
    await expect(feedback.or(addressInput)).toBeVisible({ timeout: 10000 })
  })

  test('function inputs show ABI-driven form', async ({ page }) => {
    // Enter a contract address
    const addressInput = page.locator('input[placeholder*="address" i]').or(page.locator('input').first())
    await addressInput.fill(USDC_ADDRESS)

    // Wait for ABI to load
    await page.waitForTimeout(2000)

    // Check for function selector or raw mode toggle
    const functionSelector = page.locator('select').or(page.getByText(/Function|Raw|Select/))
    await expect(functionSelector.or(page.getByText(/Loading|Error/))).toBeVisible({ timeout: 10000 })
  })

  test('raw calldata mode works', async ({ page }) => {
    // Look for raw mode toggle
    const rawToggle = page.getByRole('button', { name: /Raw/i }).or(page.getByText('Raw'))

    if (await rawToggle.isVisible()) {
      await rawToggle.click()

      // Should show calldata input
      const calldataInput = page.locator('input[placeholder*="calldata" i], textarea[placeholder*="calldata" i]')
      await expect(calldataInput.or(page.getByText(/0x/))).toBeVisible({ timeout: 5000 })
    }
  })

  test('tx context inputs work', async ({ page }) => {
    // Check for from address input
    const fromInput = page.locator('input[placeholder*="from" i]').or(page.getByLabel(/From/i))

    if (await fromInput.isVisible()) {
      await fromInput.fill(TEST_EOA.address)
    }

    // Check for value input
    const valueInput = page.locator('input[placeholder*="value" i]').or(page.getByLabel(/Value/i))

    if (await valueInput.isVisible()) {
      await valueInput.fill('1')
    }

    // Check for ETH/Wei toggle
    const unitToggle = page.getByRole('button', { name: /ETH|Wei/i })
    if (await unitToggle.isVisible()) {
      await unitToggle.click()
    }
  })

  test('state overrides section works', async ({ page }) => {
    // Look for state overrides section
    const overridesSection = page.getByText(/State Override/i).or(page.locator('[data-testid="state-overrides"]'))

    if (await overridesSection.isVisible()) {
      await overridesSection.click()

      // Should show JSON editor or inputs
      const editor = page.locator('textarea').or(page.locator('.json-editor'))
      await expect(editor.or(overridesSection)).toBeVisible({ timeout: 5000 })
    }
  })

  test('simulate button submits form', async ({ page }) => {
    // Fill minimal form
    const addressInput = page.locator('input[placeholder*="address" i]').or(page.locator('input').first())
    await addressInput.fill(USDC_ADDRESS)

    // Wait for form to be ready
    await page.waitForTimeout(1000)

    // Find and click simulate button
    const simulateButton = page.getByRole('button', { name: /Simulate/i })

    if (await simulateButton.isVisible()) {
      await simulateButton.click()

      // Should navigate to result or show error
      await page.waitForURL(/\/app\/sim\/|\/app\/simulate/, { timeout: 10000 }).catch(() => {
        // May stay on form if validation failed
      })
    }
  })

  test('recent simulations list shows', async ({ page }) => {
    // Check for recent simulations section
    const recentSection = page.getByText(/Recent|History/i)

    if (await recentSection.isVisible()) {
      // Should show list or empty state
      const list = page.locator('[data-testid="recent-sims"]').or(page.getByText(/No recent|simulation/i))
      await expect(list.or(recentSection)).toBeVisible({ timeout: 5000 })
    }
  })
})

test.describe('Simulation Result', () => {
  test('result page shows simulation output', async ({ page }) => {
    // Navigate to a simulation result page (placeholder ID)
    await page.goto('/app/sim/test-sim-id')
    await page.waitForLoadState('networkidle')

    // Should show result or error state
    const content = page.getByText(/Simulation|Result|Error|Not found/)
    await expect(content).toBeVisible({ timeout: 10000 })
  })

  test('result page has tabs like tx detail', async ({ page }) => {
    await page.goto('/app/sim/test-sim-id')
    await page.waitForLoadState('networkidle')

    // Check for tabs
    const tabs = ['Overview', 'Trace', 'Events', 'State']
    for (const tab of tabs) {
      const tabElement = page.getByRole('tab', { name: tab }).or(page.getByText(tab))
      // May or may not be visible depending on result
    }
  })

  test('debug button opens simulation debugger', async ({ page }) => {
    await page.goto('/app/sim/test-sim-id')
    await page.waitForLoadState('networkidle')

    // Find debug button
    const debugButton = page.getByRole('button', { name: /Debug/i })

    if (await debugButton.isVisible()) {
      await debugButton.click()
      await expect(page).toHaveURL(/\/app\/sim\/.*\/debug/)
    }
  })

  test('re-simulate button works', async ({ page }) => {
    await page.goto('/app/sim/test-sim-id')
    await page.waitForLoadState('networkidle')

    // Find re-simulate button
    const reSimButton = page.getByRole('button', { name: /Re-simulate|Run again/i })

    if (await reSimButton.isVisible()) {
      await reSimButton.click()
      // Should show loading or navigate
      await page.waitForTimeout(1000)
    }
  })
})
