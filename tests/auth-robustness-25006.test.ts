import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import { createApiApp, type ApiAppOptions } from '../src/apiApp';
import {
  AdminUseCases,
  AuthUseCases,
  ForumUseCases,
  NotificationUseCases,
  ProfileUseCases,
  StacksUseCases,
} from '../src/layers/07-application';
import type { IAuthContract, IProfileRepository } from '../src/layers/11-repository-contracts';
import {
  detectSupabaseKeyType,
  InMemoryDemoAdminRepository,
  InMemoryDemoAuthAdapter,
  InMemoryDemoForumRepository,
  InMemoryDemoStacksRepository,
  isReadOnlyDatabaseError,
  READ_ONLY_DB_USER_MESSAGE,
} from '../src/layers/12-data-adapters/server';
import { LocalStorageBioDraftAdapter } from '../src/layers/13-persistence';
import type { ServerContainer } from '../src/serverCompositionRoot';

function buildContainer(overrides?: {
  auth?: Partial<IAuthContract>;
  profile?: Partial<IProfileRepository>;
}): ServerContainer {
  const demo = new InMemoryDemoAuthAdapter();
  const authContract: IAuthContract = {
    register: (d) => demo.register(d),
    login: (d) => demo.login(d),
    refreshSession: (t) => demo.refreshSession(t),
    getCurrentUser: (t) => demo.getCurrentUser(t),
    logout: (t) => demo.logout(t),
    requestPasswordReset: (e) => demo.requestPasswordReset(e),
    confirmPasswordReset: (t, p) => demo.confirmPasswordReset(t, p),
    verifyEmail: (t) => demo.verifyEmail(t),
    changePassword: (c, n, t) => demo.changePassword(c, n, t),
    changeEmail: (e, t) => demo.changeEmail(e, t),
    listActiveSessions: (t) => demo.listActiveSessions(t),
    revokeSession: (id, t) => demo.revokeSession(id, t),
    softDeleteAccount: (t) => demo.softDeleteAccount(t),
    ...overrides?.auth,
  };

  const profileRepository: IProfileRepository = {
    getByUsername: (u, t) => demo.getByUsername(u, t),
    getById: (id, t) => demo.getById(id, t),
    listPublicProfiles: (l, o) => demo.listPublicProfiles(l, o),
    searchProfiles: (q, l) => demo.searchProfiles(q, l),
    updateProfile: (id, p, t) => demo.updateProfile(id, p, t),
    uploadAvatarBinary: (id, input) => demo.uploadAvatarBinary(id, input),
    ...overrides?.profile,
  };

  const demoStacks = new InMemoryDemoStacksRepository();
  const demoAdmin = new InMemoryDemoAdminRepository(demo);
  const demoForum = new InMemoryDemoForumRepository(demo);

  return {
    mode: 'demo',
    authContract,
    profileRepository,
    notificationRepository: demo,
    stacksRepository: demoStacks,
    challengeRepository: demoStacks,
    adminRepository: demoAdmin,
    postRepository: demoForum,
    commentRepository: demoForum,
    reactionRepository: demoForum,
    auditLogger: demo,
    authUseCases: new AuthUseCases({ authContract, auditLogger: demo }),
    profileUseCases: new ProfileUseCases({
      profileRepository,
      bioDraftStorage: new LocalStorageBioDraftAdapter(),
      auditLogger: demo,
    }),
    notificationUseCases: new NotificationUseCases({
      repository: demo,
      auditLogger: demo,
    }),
    stacksUseCases: new StacksUseCases({
      stacksRepository: demoStacks,
      challengeRepository: demoStacks,
    }),
    adminUseCases: new AdminUseCases({
      repository: demoAdmin,
      auditLogger: demo,
    }),
    forumUseCases: new ForumUseCases({
      postRepository: demoForum,
      commentRepository: demoForum,
      reactionRepository: demoForum,
    }),
    demoAdapter: demo,
  };
}

async function withServer(
  container: ServerContainer,
  fn: (baseUrl: string) => Promise<void>,
  options?: ApiAppOptions,
): Promise<void> {
  const app = createApiApp(container, options);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    server.close();
    throw new Error('Failed to bind test server');
  }
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test('detectSupabaseKeyType accurately classifies missing, same_as_anon, publishable, secret, and jwt keys', () => {
  assert.equal(detectSupabaseKeyType(undefined, 'sb_publishable_abc'), 'missing');
  assert.equal(detectSupabaseKeyType('   ', 'sb_publishable_abc'), 'missing');
  assert.equal(
    detectSupabaseKeyType('sb_publishable_abc', 'sb_publishable_abc'),
    'same_as_anon',
  );
  assert.equal(
    detectSupabaseKeyType('sb_publishable_other', 'sb_publishable_abc'),
    'publishable',
  );
  assert.equal(
    detectSupabaseKeyType('sb_secret_xyz123', 'sb_publishable_abc'),
    'secret',
  );
  assert.equal(
    detectSupabaseKeyType('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.sig', 'sb_publishable_abc'),
    'jwt',
  );
});

test('isReadOnlyDatabaseError detects SQLSTATE 25006 and read-only transaction messages while ignoring unrelated errors', () => {
  assert.equal(isReadOnlyDatabaseError({ code: '25006', message: 'error' }), true);
  assert.equal(
    isReadOnlyDatabaseError({ message: 'cannot execute INSERT in a read-only transaction' }),
    true,
  );
  assert.equal(isReadOnlyDatabaseError({ details: 'SQLSTATE 25006 read_only_sql_transaction' }), true);
  assert.equal(isReadOnlyDatabaseError('ERROR: 25006 read-only'), true);
  assert.equal(isReadOnlyDatabaseError({ code: '23505', message: 'duplicate key' }), false);
  assert.equal(isReadOnlyDatabaseError(new Error('Invalid login credentials')), false);
});

test('/api/health exposes serviceRoleKeyType, hasServiceRole, dbWritable, and readOnlyMode', async () => {
  const prevService = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevAnon = process.env.SUPABASE_ANON_KEY;
  const prevViteAnon = process.env.VITE_SUPABASE_ANON_KEY;

  try {
    process.env.SUPABASE_ANON_KEY = 'sb_publishable_test_anon';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_publishable_test_anon';

    await withServer(
      buildContainer(),
      async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/health?fresh=1`);
        assert.equal(res.status, 200);
        const body = (await res.json()) as Record<string, unknown>;
        assert.equal(body.ok, true);
        assert.equal(body.serviceRoleKeyType, 'same_as_anon');
        assert.equal(body.hasServiceRole, false);
        assert.equal(body.dbWritable, false);
        assert.equal(body.readOnlyMode, true);
        assert.equal(body.dbCheckReason, '25006_read_only_sql_transaction');
      },
      {
        probeDbWritability: async () => ({
          dbWritable: false,
          readOnlyMode: true,
          dbCheckReason: '25006_read_only_sql_transaction',
        }),
      },
    );

    process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_real_service_role_key';
    await withServer(
      buildContainer(),
      async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/health?fresh=1`);
        assert.equal(res.status, 200);
        const body = (await res.json()) as Record<string, unknown>;
        assert.equal(body.serviceRoleKeyType, 'secret');
        assert.equal(body.hasServiceRole, true);
        assert.equal(body.dbWritable, true);
        assert.equal(body.readOnlyMode, false);
      },
      {
        probeDbWritability: async () => ({
          dbWritable: true,
          readOnlyMode: false,
        }),
      },
    );
  } finally {
    if (prevService === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevService;
    if (prevAnon === undefined) delete process.env.SUPABASE_ANON_KEY;
    else process.env.SUPABASE_ANON_KEY = prevAnon;
    if (prevViteAnon === undefined) delete process.env.VITE_SUPABASE_ANON_KEY;
    else process.env.VITE_SUPABASE_ANON_KEY = prevViteAnon;
  }
});

test('BFF auth and profile endpoints return HTTP 503 with Arabic read-only DB message on 25006 errors and preserve login diagnostics', async () => {
  // 1. Read-only DB 503 mapping on register & login & profile update & account soft-delete
  const readOnlyContainer = buildContainer({
    auth: {
      async register() {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      },
      async login() {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      },
      async softDeleteAccount() {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      },
    },
    profile: {
      async updateProfile() {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      },
      async uploadAvatarBinary() {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      },
    },
  });

  await withServer(readOnlyContainer, async (baseUrl) => {
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ro@yemendevs.org',
        password: 'StrongPassword2026!',
        username: 'ro_tester',
        displayName: 'مطور اختبار',
      }),
    });
    assert.equal(regRes.status, 503);
    assert.equal(((await regRes.json()) as { error?: string }).error, READ_ONLY_DB_USER_MESSAGE);

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ro@yemendevs.org',
        password: 'StrongPassword2026!',
      }),
    });
    assert.equal(loginRes.status, 503);
    assert.equal(((await loginRes.json()) as { error?: string }).error, READ_ONLY_DB_USER_MESSAGE);

    const demoLogin = await readOnlyContainer.demoAdapter!.login({
      email: 'demo@yemendevs.org',
      password: 'YemenDevsDemo2026!',
    });

    const patchRes = await fetch(`${baseUrl}/api/profile/me`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `yd_session=${demoLogin.accessToken}`,
      },
      body: JSON.stringify({ displayName: 'اسم محدث' }),
    });
    assert.equal(patchRes.status, 503);
    assert.equal(((await patchRes.json()) as { error?: string }).error, READ_ONLY_DB_USER_MESSAGE);

    const tinyPngBytes = await sharp({
      create: {
        width: 8,
        height: 8,
        channels: 4,
        background: { r: 20, g: 184, b: 166, alpha: 1 },
      },
    })
      .png()
      .toBuffer();
    const form = new FormData();
    form.append('avatar', new Blob([new Uint8Array(tinyPngBytes)], { type: 'image/png' }), 'avatar.png');
    const avatarRes = await fetch(`${baseUrl}/api/profile/avatar`, {
      method: 'POST',
      headers: {
        Cookie: `yd_session=${demoLogin.accessToken}`,
      },
      body: form,
    });
    assert.equal(avatarRes.status, 503);
    assert.equal(((await avatarRes.json()) as { error?: string }).error, READ_ONLY_DB_USER_MESSAGE);

    const delRes = await fetch(`${baseUrl}/api/auth/account`, {
      method: 'DELETE',
      headers: {
        Cookie: `yd_session=${demoLogin.accessToken}`,
      },
    });
    assert.equal(delRes.status, 503);
    assert.equal(((await delRes.json()) as { error?: string }).error, READ_ONLY_DB_USER_MESSAGE);
  });

  // 2. Preserves detailed Arabic login error for user_not_found
  const userNotFoundContainer = buildContainer({
    auth: {
      async login() {
        throw new Error('الحساب غير موجود. تأكد من البريد الإلكتروني أو أنشئ حساباً جديداً.');
      },
    },
  });

  await withServer(userNotFoundContainer, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'missing@yemendevs.org',
        password: 'StrongPassword2026!',
      }),
    });
    assert.equal(res.status, 401);
    const body = (await res.json()) as { error?: string };
    assert.match(body.error ?? '', /الحساب غير موجود/);
  });
});

test('20261210_fix_auth_robustness.sql defines consolidated trigger, sync_profile_admin_flag INSERT guard, ensure_user_profile, and check_db_writable', () => {
  const migrationPath = path.resolve(
    process.cwd(),
    'supabase',
    'migrations',
    '20261210_fix_auth_robustness.sql',
  );
  assert.equal(fs.existsSync(migrationPath), true, 'Expected 20261210_fix_auth_robustness.sql');
  const sql = fs.readFileSync(migrationPath, 'utf8');

  assert.match(sql, /create or replace function public\.sync_profile_admin_flag\(\)/i);
  assert.match(sql, /if tg_op = 'INSERT' then/i);
  assert.match(sql, /drop trigger if exists on_auth_user_created on auth\.users;/i);
  assert.match(sql, /drop trigger if exists on_auth_user_created_profile on auth\.users;/i);
  assert.match(sql, /drop function if exists public\.handle_new_auth_user\(\);/i);
  assert.match(sql, /create or replace function public\.handle_new_user\(\)/i);
  assert.match(sql, /if tg_op <> 'INSERT' then/i);
  assert.match(sql, /create trigger on_auth_user_created\s+after insert on auth\.users/i);
  assert.match(sql, /create or replace function public\.ensure_user_profile\(/i);
  assert.match(sql, /create or replace function public\.check_db_writable\(\)/i);
  assert.match(sql, /when sqlstate '25006' then/i);
});
