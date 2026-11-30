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

test('mobile viewport uses fixed bottom navigation bar and header search', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const mobileNav = page.getByRole('navigation', { name: /التنقل السريع للجوال|Mobile Quick Navigation/i });
  await expect(mobileNav).toBeVisible();
  const navBox = await mobileNav.boundingBox();
  expect(navBox).not.toBeNull();
  expect(navBox!.y + navBox!.height).toBeGreaterThanOrEqual(840);

  // Header search toggle opens search inside main header
  const openSearchBtn = page.getByRole('button', { name: /فتح البحث|Open search/i });
  await expect(openSearchBtn).toBeVisible();
  await openSearchBtn.click();
  await expect(page.getByRole('searchbox', { name: /بحث في المنصة|Search platform/i })).toBeVisible();

  // Bottom navigation switches routes smoothly
  await mobileNav.getByRole('button', { name: 'المشاريع' }).click();
  await expect(page.getByRole('heading', { name: /معرض المشاريع/ })).toBeVisible();
});
