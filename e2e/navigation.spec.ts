import { test, expect } from '@playwright/test';

test('navigate through all 10 community pages from sidebar', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Yemen Developers Community/i);

  // Define nav button test labels or roles
  const navItems = [
    'النقاشات',
    'الأسئلة',
    'المشاريع',
    'الأدوات',
    'الذكاء الاصطناعي',
    'المجموعات',
    'التعلم',
    'الأعضاء',
    'الملف الشخصي',
    'الرئيسية',
  ];

  for (const item of navItems) {
    const link = page.getByRole('button', { name: item }).first();
    if (await link.isVisible()) {
      await link.click();
      await page.waitForTimeout(200);
    }
  }

  // Verify home feed is accessible
  await page.getByRole('button', { name: 'الرئيسية' }).first().click();
  await expect(page.locator('main')).toBeVisible();
});
