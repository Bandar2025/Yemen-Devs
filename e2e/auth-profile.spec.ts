import { expect, test } from '@playwright/test';

test.describe.serial('Phase 2 Auth & Profile Flows', () => {
  test('Unauthenticated visit to /settings/profile redirects to /login', async ({ page }) => {
    await page.goto('/settings/profile');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator('#login-email')).toBeVisible();
  });

  test('Private profile /u/private_dev renders 404 state', async ({ page }) => {
    await page.goto('/u/private_dev');
    await expect(page.getByText('404')).toBeVisible();
    await expect(page.getByText(/الملف الشخصي غير موجود|Profile Not Found/)).toBeVisible();
  });

  test('Full lifecycle: register -> verify email -> login -> edit profile -> reload session -> logout', async ({
    page,
  }) => {
    const uniqueSuffix = Date.now().toString().slice(-6);
    const email = `e2e_${uniqueSuffix}@yemendevs.org`;
    const username = `e2e_dev_${uniqueSuffix}`;
    const password = 'YemenDevsStrongPassword2026!';

    // 1. Register
    await page.goto('/register');
    await page.fill('#register-display-name', 'مطور اختبار');
    await page.fill('#register-username', username);
    await page.fill('#register-email', email);
    await page.fill('#register-password', password);
    await page.click('button[type="submit"]');

    // 2. Verify Email (routed to /verify-email?token=...)
    await expect(page).toHaveURL(/\/verify-email/);
    await page.click('button[type="submit"]');
    await expect(page.getByRole('status')).toContainText(/تم تأكيد البريد الإلكتروني|Email verified/);

    // 3. Login
    await page.goto('/login');
    await page.fill('#login-email', email);
    await page.fill('#login-password', password);
    await page.click('button[type="submit"]');

    // Redirected to /settings/profile once logged in
    await expect(page).toHaveURL(/\/settings\/profile/);
    await expect(page.locator('#profile-display-name')).toBeVisible();

    // 4. Verify localStorage has NO JWT or access_token
    const localStorageDump = await page.evaluate(() => JSON.stringify(window.localStorage));
    expect(localStorageDump).not.toMatch(/access_token|refresh_token|demo_acc_|eyJ/);

    // 5. Edit Profile
    await page.fill('#profile-display-name', 'مطور اختبار محدث');
    await page.fill('#profile-bio', 'سيرة ذاتية محفوظة عبر Express BFF');
    await page.click('button[type="submit"]');
    await expect(page.getByRole('status')).toContainText(/تم حفظ تعديلات الملف الشخصي|Profile settings saved/);

    // 6. Reload page while logged in -> session persists via HttpOnly cookie
    await page.reload();
    await expect(page).toHaveURL(/\/settings\/profile/);
    await expect(page.locator('#profile-display-name')).toHaveValue('مطور اختبار محدث');

    // 7. Logout from Account Settings
    await page.goto('/settings/account');
    await page.getByRole('button', { name: /تسجيل الخروج|Sign Out/ }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test('Login failure 5+ times triggers HTTP 429 rate limit response', async ({ page }) => {
    await page.goto('/login');

    let saw429 = false;
    for (let i = 0; i < 6; i += 1) {
      const responsePromise = page.waitForResponse((res) =>
        res.url().includes('/api/auth/login'),
      );
      await page.fill('#login-email', 'attacker@yemendevs.org');
      await page.fill('#login-password', 'WrongPassword123!');
      await page.click('button[type="submit"]');
      const res = await responsePromise;
      if (res.status() === 429) {
        saw429 = true;
        break;
      }
    }

    expect(saw429).toBe(true);
    await expect(page.getByRole('alert')).toContainText(/تم تجاوز الحد المسموح|محاولات/);
  });
});
