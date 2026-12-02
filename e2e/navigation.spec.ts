import { test, expect } from '@playwright/test';

test('navigate through all 10 community pages from sidebar', async ({ page }) => {
  await page.goto('/');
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
