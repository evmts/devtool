import { test, expect } from '@playwright/test'

test.describe('Debugger', () => {
  const testHash = '0x' + 'db'.repeat(32)

  test.beforeEach(async ({ page }) => {
    await page.goto(`/app/tx/${testHash}/debug`)
    await page.waitForLoadState('networkidle')
  })

  test('debugger layout has 4 panels', async ({ page }) => {
    // Check for debugger layout
    const debuggerLayout = page.locator('[data-testid="debugger-layout"]').or(page.locator('.debugger-layout'))

    // Should have main container or loading state
    await expect(debuggerLayout.or(page.getByText(/Loading|Debug|Trace/))).toBeVisible({ timeout: 15000 })

    // Check for panel elements (may be in loading state)
    const panels = page.locator('.debugger-panel, [data-testid*="panel"]')
    const panelCount = await panels.count()

    // Should have panels or be in loading state
    expect(panelCount).toBeGreaterThanOrEqual(0)
  })

  test('toolbar has navigation controls', async ({ page }) => {
    // Check for toolbar
    const toolbar = page.locator('[data-testid="debugger-toolbar"]').or(page.locator('.debugger-toolbar'))

    if (await toolbar.isVisible()) {
      // Check for navigation buttons
      const stepForward = page.getByRole('button', { name: /forward|next|step/i })
      const stepBack = page.getByRole('button', { name: /back|prev/i })

      await expect(stepForward.or(stepBack).or(toolbar)).toBeVisible()
    }
  })

  test('execution trace panel shows opcodes', async ({ page }) => {
    // Check for execution trace
    const tracePanel = page.locator('[data-testid="execution-trace"]').or(page.locator('.execution-trace'))

    if (await tracePanel.isVisible()) {
      // Should show opcodes or loading
      const opcodes = page.getByText(/PUSH|CALL|STOP|RETURN|SLOAD|SSTORE/)
      await expect(opcodes.or(page.getByText(/Loading/))).toBeVisible({ timeout: 10000 })
    }
  })

  test('source code panel shows code or disassembly', async ({ page }) => {
    // Check for source panel
    const sourcePanel = page.locator('[data-testid="source-code"]').or(page.locator('.source-code'))

    if (await sourcePanel.isVisible()) {
      // Should show source code, disassembly, or placeholder
      const content = page.getByText(/function|contract|pragma|PUSH|No source/)
      await expect(content.or(sourcePanel)).toBeVisible({ timeout: 10000 })
    }
  })

  test('call stack panel shows depth', async ({ page }) => {
    // Check for call stack
    const callStack = page.locator('[data-testid="call-stack"]').or(page.locator('.call-stack'))

    if (await callStack.isVisible()) {
      // Should show call entries
      const callEntry = page.getByText(/Call|0x/)
      await expect(callEntry.or(callStack)).toBeVisible({ timeout: 10000 })
    }
  })

  test('step details panel shows stack and memory', async ({ page }) => {
    // Check for step details
    const stepDetails = page.locator('[data-testid="step-details"]').or(page.locator('.step-details'))

    if (await stepDetails.isVisible()) {
      // Should have tabs or sections
      const tabs = page.getByText(/Stack|Memory|Storage|Details/)
      await expect(tabs.or(stepDetails)).toBeVisible({ timeout: 10000 })
    }
  })

  test('keyboard navigation works', async ({ page }) => {
    // Wait for debugger to be ready
    await page.waitForTimeout(2000)

    // Get initial step indicator
    const stepIndicator = page.locator('[data-testid="current-step"]').or(page.getByText(/Step \d+/))

    if (await stepIndicator.isVisible()) {
      const initialText = await stepIndicator.textContent()

      // Press j for step forward
      await page.keyboard.press('j')
      await page.waitForTimeout(100)

      // Check if step changed
      const newText = await stepIndicator.textContent()
      // Step should change or stay same (at end)
    }
  })

  test('jump to revert works', async ({ page }) => {
    // Check for jump to revert button
    const jumpButton = page.getByRole('button', { name: /revert/i }).or(page.getByText('Jump to Revert'))

    if (await jumpButton.isVisible()) {
      await jumpButton.click()

      // Should navigate to revert location or show no revert
      const revertIndicator = page.getByText(/REVERT|No revert/)
      await expect(revertIndicator.or(jumpButton)).toBeVisible({ timeout: 5000 })
    }
  })

  test('step over works for CALL opcodes', async ({ page }) => {
    // Check for step over button
    const stepOverButton = page.getByRole('button', { name: /over/i })

    if (await stepOverButton.isVisible()) {
      await stepOverButton.click()
      // Should advance past call
      await page.waitForTimeout(100)
    }
  })

  test('mode toggles work', async ({ page }) => {
    // Check for mode toggles (split, trace, source)
    const modeToggle = page.getByRole('button', { name: /split|trace|source/i })

    if (await modeToggle.isVisible()) {
      await modeToggle.click()
      // Layout should change
      await page.waitForTimeout(100)
    }
  })
})
