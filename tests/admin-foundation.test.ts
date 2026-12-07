import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import cookieParser from 'cookie-parser';
import express from 'express';
import { matchStandalonePath } from '../src/layers/05-routing';
import { AdminUseCases, AuthUseCases } from '../src/layers/07-application';
import { isAdminRole, isStaffRole, resolveEffectiveRole, type UserRole } from '../src/layers/08-domain';
import {
  InMemoryDemoAdminRepository,
  InMemoryDemoAuthAdapter,
} from '../src/layers/12-data-adapters/server';
import { createAdminMiddlewares, type AdminRequest } from '../src/middleware/adminAuth';

test('Standalone routing recognizes all /admin routes cleanly', () => {
  assert.equal(matchStandalonePath('/admin')?.id, 'admin-dashboard');
  assert.equal(matchStandalonePath('/admin/users')?.id, 'admin-users');
  assert.equal(matchStandalonePath('/admin/reports')?.id, 'admin-reports');
  assert.equal(matchStandalonePath('/admin/content')?.id, 'admin-content');
  assert.equal(matchStandalonePath('/admin/audit')?.id, 'admin-audit');
});

test('Domain RBAC helpers distinguish admin, moderator, and standard users', () => {
  assert.equal(resolveEffectiveRole('admin', false), 'admin');
  assert.equal(resolveEffectiveRole('moderator', false), 'moderator');
  assert.equal(resolveEffectiveRole(undefined, true), 'admin');
  assert.equal(resolveEffectiveRole(undefined, false), 'user');

  assert.equal(isStaffRole('admin'), true);
  assert.equal(isStaffRole('moderator'), true);
  assert.equal(isStaffRole('user'), false);

  assert.equal(isAdminRole('admin'), true);
  assert.equal(isAdminRole('moderator'), false);
  assert.equal(isAdminRole('user'), false);
});

test('AdminUseCases enforces self-protection, role governance, moderation, and curation', async () => {
  const demoAuth = new InMemoryDemoAuthAdapter();
  const adminRepo = new InMemoryDemoAdminRepository(demoAuth);
  const adminUseCases = new AdminUseCases({
    repository: adminRepo,
    auditLogger: demoAuth,
  });

  const initialStats = await adminUseCases.getStats();
  assert.ok(initialStats.totalUsers >= 2);
  assert.ok(initialStats.openReports >= 1);

  // Prevent self-demotion
  await assert.rejects(
    () => adminUseCases.updateUserRole('demo-user-1', 'demo-user-1', 'user'),
    /سحب صلاحية المدير/,
  );

  // Prevent self-suspension
  await assert.rejects(
    () => adminUseCases.suspendUser('demo-user-1', 'demo-user-1', 7, 'self test'),
    /حظر أو إيقاف حسابك/,
  );

  // Promote user to moderator & suspend/unsuspend another user
  const promoted = await adminUseCases.updateUserRole(
    'demo-user-1',
    'demo-private-user',
    'moderator',
  );
  assert.equal(promoted.role, 'moderator');
  assert.equal(await adminRepo.getRoleByUserId('demo-private-user'), 'moderator');

  const suspended = await adminUseCases.suspendUser(
    'demo-user-1',
    'demo-private-user',
    7,
    'policy violation',
  );
  assert.ok(suspended.suspendedUntil);
  // Suspended staff lose active staff resolution in getRoleByUserId
  assert.equal(await adminRepo.getRoleByUserId('demo-private-user'), 'user');

  const unsuspended = await adminUseCases.suspendUser(
    'demo-user-1',
    'demo-private-user',
    null,
  );
  assert.equal(unsuspended.suspendedUntil, null);
  assert.equal(await adminRepo.getRoleByUserId('demo-private-user'), 'moderator');

  // Reports submission & resolution
  const createdReport = await adminUseCases.submitReport('demo-private-user', {
    targetType: 'post',
    targetId: 'post-demo-99',
    targetTitle: 'منشور تجريبي للفحص',
    reason: 'محتوى غير مناسب للاختبار',
    details: 'تفاصيل الفحص',
  });
  assert.equal(createdReport.status, 'pending');

  const resolvedReport = await adminUseCases.resolveReport('demo-user-1', {
    reportId: createdReport.id,
    status: 'resolved',
    resolutionNote: 'تمت المعالجة بنجاح',
  });
  assert.equal(resolvedReport.status, 'resolved');
  assert.equal(resolvedReport.resolvedBy, 'demo-user-1');

  // Curated content create & delete
  const curated = await adminUseCases.upsertCuratedContent('demo-user-1', {
    kind: 'governorate_hub',
    titleAr: 'تجمع مطوري حضرموت',
    titleEn: 'Hadhramaut Developers Chapter',
    summaryAr: 'ملتقى أسبوعي لهندسة البرمجيات والأنظمة الموزعة في المكلا وسيئون.',
    summaryEn: 'Weekly systems architecture meetup in Mukalla and Seiyun.',
    category: 'community',
    status: 'published',
    featured: true,
    externalUrl: null,
  });
  assert.equal(curated.kind, 'governorate_hub');

  await adminUseCases.deleteCuratedContent('demo-user-1', curated.id);
  const allCurated = await adminUseCases.listCuratedContent(true);
  assert.equal(
    allCurated.some((item) => item.id === curated.id),
    false,
  );

  // Audit log captured admin mutations
  const logs = await adminUseCases.listAuditLogs(20);
  assert.ok(logs.some((entry) => entry.action === 'admin.role.update'));
  assert.ok(logs.some((entry) => entry.action === 'report.resolve'));
});

test('Express RBAC middlewares enforce 401 unauthenticated and 403 isolation for user vs moderator vs admin', async () => {
  const demoAuth = new InMemoryDemoAuthAdapter();
  const authUseCases = new AuthUseCases({ authContract: demoAuth, auditLogger: demoAuth });
  const adminRepository = new InMemoryDemoAdminRepository(demoAuth);
  const adminUseCases = new AdminUseCases({ repository: adminRepository, auditLogger: demoAuth });

  const { requireStaff, requireAdmin } = createAdminMiddlewares({
    sessionCookieName: 'yd_session',
    authUseCases,
    adminRepository,
  });

  const app = express();
  app.use(express.json());
  app.use(cookieParser());

  app.post('/api/auth/login', async (req, res) => {
    const result = await authUseCases.login(req.body);
    res.cookie('yd_session', result.accessToken, { httpOnly: true, path: '/' });
    res.json({ ok: true });
  });
  app.get('/api/admin/overview', requireStaff, async (_req, res) => {
    res.json({ ok: true, data: await adminUseCases.getStats() });
  });
  app.get('/api/admin/reports', requireStaff, async (_req, res) => {
    res.json({ ok: true, data: await adminUseCases.listReports() });
  });
  app.get('/api/admin/users', requireAdmin, async (_req, res) => {
    res.json({ ok: true, data: await adminUseCases.listUsers() });
  });
  app.patch('/api/admin/users/:id/role', requireAdmin, async (req: AdminRequest, res) => {
    const updated = await adminUseCases.updateUserRole(
      req.adminUser!.id,
      String(req.params.id),
      req.body.role as UserRole,
    );
    res.json({ ok: true, data: updated });
  });
  app.get('/api/admin/audit', requireAdmin, async (_req, res) => {
    res.json({ ok: true, data: await adminUseCases.listAuditLogs() });
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Failed to resolve ephemeral server address');
    }
    const baseUrl = `http://127.0.0.1:${address.port}`;

    // 1. Unauthenticated requests receive 401
    const unauthOverview = await fetch(`${baseUrl}/api/admin/overview`);
    assert.equal(unauthOverview.status, 401);

    const unauthUsers = await fetch(`${baseUrl}/api/admin/users`);
    assert.equal(unauthUsers.status, 401);

    // 2. Standard user receives 403 Forbidden
    const userLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'private@yemendevs.org',
        password: 'PrivateDev2026!',
      }),
    });
    assert.equal(userLogin.status, 200);
    const userCookie = userLogin.headers.get('set-cookie')?.split(';')[0] ?? '';
    assert.ok(userCookie.startsWith('yd_session='));

    const userOverview = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Cookie: userCookie },
    });
    assert.equal(userOverview.status, 403);

    const userUsers = await fetch(`${baseUrl}/api/admin/users`, {
      headers: { Cookie: userCookie },
    });
    assert.equal(userUsers.status, 403);

    // 3. Admin succeeds on all endpoints & promotes user to moderator
    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'demo@yemendevs.org',
        password: 'YemenDevsDemo2026!',
      }),
    });
    assert.equal(adminLogin.status, 200);
    const adminCookie = adminLogin.headers.get('set-cookie')?.split(';')[0] ?? '';
    assert.ok(adminCookie.startsWith('yd_session='));

    const adminOverview = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(adminOverview.status, 200);

    const promoteRes = await fetch(`${baseUrl}/api/admin/users/demo-private-user/role`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
      },
      body: JSON.stringify({ role: 'moderator' }),
    });
    assert.equal(promoteRes.status, 200);

    // 4. Moderator accesses staff endpoints (200) but is blocked from admin-only endpoints (403)
    const modOverview = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Cookie: userCookie },
    });
    assert.equal(modOverview.status, 200);

    const modReports = await fetch(`${baseUrl}/api/admin/reports`, {
      headers: { Cookie: userCookie },
    });
    assert.equal(modReports.status, 200);

    const modUsers = await fetch(`${baseUrl}/api/admin/users`, {
      headers: { Cookie: userCookie },
    });
    assert.equal(modUsers.status, 403);

    const modAudit = await fetch(`${baseUrl}/api/admin/audit`, {
      headers: { Cookie: userCookie },
    });
    assert.equal(modAudit.status, 403);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  }
});

test('createApiApp passes non-/api Vite module and asset routes through untouched on Express', async () => {
  const { createApiApp } = await import('../src/apiApp');
  const app = createApiApp();
  let passedThroughUrl: string | null = null;
  app.use((req, res) => {
    passedThroughUrl = req.url;
    res.status(200).send('OK');
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Failed to resolve ephemeral server address');
    }
    const baseUrl = `http://127.0.0.1:${address.port}`;

    const mainRes = await fetch(`${baseUrl}/src/main.tsx`);
    assert.equal(mainRes.status, 200);
    assert.equal(passedThroughUrl, '/src/main.tsx');

    const viteRes = await fetch(`${baseUrl}/@vite/client`);
    assert.equal(viteRes.status, 200);
    assert.equal(passedThroughUrl, '/@vite/client');

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { ok?: boolean };
    assert.equal(healthJson.ok, true);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  }
});

test('All lazy-loaded Admin pages and AdminLayout expose default exports properly', async () => {
  const modules = await Promise.all([
    import('../src/layers/02-presentation/pages/admin/AdminLayout'),
    import('../src/layers/02-presentation/pages/admin/AdminDashboardPage'),
    import('../src/layers/02-presentation/pages/admin/AdminUsersPage'),
    import('../src/layers/02-presentation/pages/admin/AdminReportsPage'),
    import('../src/layers/02-presentation/pages/admin/AdminContentPage'),
    import('../src/layers/02-presentation/pages/admin/AdminAuditPage'),
  ]);

  for (const mod of modules) {
    assert.equal(typeof mod.default, 'function');
  }
});




