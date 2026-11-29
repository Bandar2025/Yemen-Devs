import { test, expect } from '@playwright/test';

test('toggle direction between rtl and ltr without horizontal overflow', async ({ page }) => {
  await page.goto('/');

  const html = page.locator('html');
  const initialDir = await html.getAttribute('dir');
  expect(initialDir).toBe('rtl');

  // Toggle direction button (LTR/RTL button in topbar)
  const dirToggle = page.getByRole('button', { name: /LTR|RTL|العربية|English/i }).first();
  if (await dirToggle.isVisible()) {
    await dirToggle.click();
    await page.waitForTimeout(300);
  }

  // Check no horizontal scroll overflow on body
  const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  const windowWidth = await page.evaluate(() => window.innerWidth);
  expect(bodyWidth).toBeLessThanOrEqual(windowWidth + 5);
});
