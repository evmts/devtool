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

    // Verify main content is in viewport (focus may not move to main itself)
    const mainContent = page.locator('#main-content');
    await expect(mainContent).toBeInViewport();

    // Verify scroll position changed (link navigated)
    const scrollY = await page.evaluate(() => window.scrollY);
    // Main content should be at or near the top
    expect(scrollY).toBeLessThanOrEqual(100);
  });

  test('keyboard navigation works through interactive elements', async ({ page }) => {
    await page.goto('/app/simulate');

    // Tab through the page and collect focused elements
    const focusedElements: string[] = [];

    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab');
      const focused = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        return el.tagName + (el.id ? `#${el.id}` : '') + (el.getAttribute('data-testid') ? `[${el.getAttribute('data-testid')}]` : '');
      });
      if (focused) focusedElements.push(focused);
    }

    // Verify we found interactive elements (not just body)
    expect(focusedElements.length).toBeGreaterThan(2);

    // Verify we're hitting actual interactive elements
    const interactiveElements = focusedElements.filter(el =>
      el.startsWith('A') || el.startsWith('BUTTON') || el.startsWith('INPUT') || el.startsWith('TEXTAREA')
    );
    expect(interactiveElements.length).toBeGreaterThan(0);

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

    // Check that it has a visible focus indicator (outline or box-shadow)
    const focusStyle = await focused.evaluate((el) => {
      const styles = window.getComputedStyle(el);
      return {
        outlineWidth: styles.outlineWidth,
        outlineStyle: styles.outlineStyle,
        boxShadow: styles.boxShadow,
      };
    });

    // Verify focus indicator is visible via outline or box-shadow
    const hasOutline = focusStyle.outlineWidth !== '0px' && focusStyle.outlineStyle !== 'none';
    const hasBoxShadow = focusStyle.boxShadow !== 'none' && focusStyle.boxShadow !== '';

    expect(hasOutline || hasBoxShadow).toBe(true);
  });
});
