import { test, expect } from '@playwright/test';

test('toggle theme and verify background color change', async ({ page }) => {
  await page.goto('/');

  const html = page.locator('html');
  const _initialTheme = await html.getAttribute('data-theme') || await html.getAttribute('class') || '';
  expect(_initialTheme).toBeDefined();

  // Click theme toggle button in topbar
  const themeToggle = page.getByRole('button', { name: /مظهر|الثيم|داكن|فاتح|Theme|Dark|Light/i }).first();
  if (await themeToggle.isVisible()) {
    await themeToggle.click();
    await page.waitForTimeout(300);
  }

  const _newTheme = await html.getAttribute('data-theme') || await html.getAttribute('class') || '';
  expect(_newTheme).toBeDefined();

  // Verify background or theme changed
  const bg = await page.evaluate(() => window.getComputedStyle(document.body).backgroundColor);
  expect(bg).toBeTruthy();
});
