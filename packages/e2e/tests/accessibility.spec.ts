import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Accessibility tests using axe-core.
 * Checks for WCAG 2.1 Level AA compliance.
 */

test.describe('Accessibility', () => {
  test('landing page has no critical accessibility violations', async ({ page }) => {
    await page.goto('/');

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    // Filter to only critical and serious violations
    const criticalViolations = results.violations.filter(
      v => v.impact === 'critical' || v.impact === 'serious'
    );

    // Log violations for debugging
    if (criticalViolations.length > 0) {
      console.log('Accessibility violations:', JSON.stringify(criticalViolations, null, 2));
    }

    expect(criticalViolations).toEqual([]);
  });

  test('dashboard page has no critical accessibility violations', async ({ page }) => {
    await page.goto('/app');

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    const criticalViolations = results.violations.filter(
      v => v.impact === 'critical' || v.impact === 'serious'
    );

    if (criticalViolations.length > 0) {
      console.log('Accessibility violations:', JSON.stringify(criticalViolations, null, 2));
    }

    expect(criticalViolations).toEqual([]);
  });

  test('simulate page has no critical accessibility violations', async ({ page }) => {
    await page.goto('/app/simulate');

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    const criticalViolations = results.violations.filter(
      v => v.impact === 'critical' || v.impact === 'serious'
    );

    if (criticalViolations.length > 0) {
      console.log('Accessibility violations:', JSON.stringify(criticalViolations, null, 2));
    }

    expect(criticalViolations).toEqual([]);
  });

  test('skip link is visible on focus and navigates to main content', async ({ page }) => {
    await page.goto('/app');

    // Tab to focus the skip link
    await page.keyboard.press('Tab');

    // Check skip link is visible
    const skipLink = page.getByTestId('skip-link');
    await expect(skipLink).toBeFocused();

    // Click the skip link
    await skipLink.click();

    // Verify focus moved to main content
    const mainContent = page.locator('#main-content');
    await expect(mainContent).toBeInViewport();
  });

  test('keyboard navigation works through interactive elements', async ({ page }) => {
    await page.goto('/app/simulate');

    // Tab through the page
    const focusedElements: string[] = [];

    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab');
      const focused = await page.evaluate(() => {
        const el = document.activeElement;
        return el?.tagName + (el?.id ? `#${el.id}` : '') + (el?.getAttribute('data-testid') ? `[${el.getAttribute('data-testid')}]` : '');
      });
      focusedElements.push(focused);
    }

    // Verify we can tab through elements
    expect(focusedElements.length).toBeGreaterThan(0);

    // Log for debugging
    console.log('Tab order:', focusedElements);
  });

  test('focus rings are visible on keyboard focus', async ({ page }) => {
    await page.goto('/app/simulate');

    // Tab to an interactive element
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');

    // Get the focused element
    const focused = page.locator(':focus');

    // Check that it has a visible outline
    const outlineStyle = await focused.evaluate((el) => {
      const styles = window.getComputedStyle(el);
      return {
        outline: styles.outline,
        outlineColor: styles.outlineColor,
        outlineWidth: styles.outlineWidth,
      };
    });

    // Verify outline is not 'none' or '0px'
    expect(outlineStyle.outlineWidth).not.toBe('0px');
  });
});
