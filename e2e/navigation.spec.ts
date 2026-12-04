import { test, expect } from '@playwright/test';

test('navigate through all 10 community pages from sidebar', async ({ page }) => {
  await page.goto('/');
  const skipBtn = page.getByRole('button', { name: /تخطي|Skip/i });
  if (await skipBtn.isVisible().catch(() => false)) {
    await skipBtn.click();
  }
  await expect(page).toHaveTitle(/Yemen Developers Community/i);

  const sidebarNav = page.locator('aside nav');
  const navItems: ReadonlyArray<{ readonly label: string; readonly path: string }> = [
    { label: 'النقاشات', path: '/discussions' },
    { label: 'الأسئلة والمشكلات', path: '/qa' },
    { label: 'المشاريع', path: '/projects' },
    { label: 'مكتبة الأدوات', path: '/tools' },
    { label: 'الذكاء الاصطناعي والتحديثات', path: '/ai-updates' },
    { label: 'المجموعات', path: '/groups' },
    { label: 'التعلم والموارد', path: '/learning' },
    { label: 'الأعضاء', path: '/members' },
    { label: 'الملف الشخصي', path: '/profile' },
    { label: 'الرئيسية', path: '/' },
  ];

  for (const item of navItems) {
    const link = sidebarNav.getByRole('button', { name: item.label, exact: true });
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${item.path === '/' ? '/$' : item.path}$`));
  }

  await expect(page.locator('main')).toBeVisible();
});

test('mobile viewport uses 5-icon bottom navigation bar and command palette search', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  const skipBtn = page.getByRole('button', { name: /تخطي|Skip/i });
  if (await skipBtn.isVisible().catch(() => false)) {
    await skipBtn.click();
  }

  const mobileNav = page.getByRole('navigation', { name: /التنقل السريع للجوال|Mobile Quick Navigation/i });
  await expect(mobileNav).toBeVisible();
  const navBox = await mobileNav.boundingBox();
  expect(navBox).not.toBeNull();
  expect(navBox!.y + navBox!.height).toBeGreaterThanOrEqual(796);

  // Header search toggle opens Command Palette search modal
  const openSearchBtn = page.getByRole('button', { name: /فتح البحث|Open search/i });
  await expect(openSearchBtn).toBeVisible();
  await openSearchBtn.click();
  await expect(page.getByRole('searchbox', { name: /بحث في المنصة|Search platform/i })).toBeVisible();
  await page.keyboard.press('Escape');

  // Bottom navigation "Explore" opens section drawer to navigate to Projects
  await mobileNav.getByRole('button', { name: /استكشف|Explore/i }).click();
  await page.getByRole('dialog', { name: /استكشف أقسام المنصة|Explore platform sections/i })
    .getByRole('button', { name: /المشاريع/ })
    .click();
  await expect(page.getByRole('heading', { name: /معرض المشاريع/ })).toBeVisible();
});
