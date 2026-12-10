import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { createApiApp } from '../src/apiApp';
import {
  AdminUseCases,
  AuthUseCases,
  ForumUseCases,
  NotificationUseCases,
  ProfileUseCases,
  StacksUseCases,
} from '../src/layers/07-application';
import type { IAuthContract, OAuthPkceStorage } from '../src/layers/11-repository-contracts';
import {
  InMemoryDemoAdminRepository,
  InMemoryDemoAuthAdapter,
  InMemoryDemoForumRepository,
  InMemoryDemoStacksRepository,
} from '../src/layers/12-data-adapters/server';
import { LocalStorageBioDraftAdapter } from '../src/layers/13-persistence';
import type { ServerContainer } from '../src/serverCompositionRoot';

function buildContainer(overrides?: Partial<IAuthContract>): ServerContainer {
  const demo = new InMemoryDemoAuthAdapter();
  const authContract: IAuthContract = {
    register: (data) => demo.register(data),
    login: (data) => demo.login(data),
    refreshSession: (token) => demo.refreshSession(token),
    getCurrentUser: (token) => demo.getCurrentUser(token),
    logout: (token) => demo.logout(token),
    requestPasswordReset: (email) => demo.requestPasswordReset(email),
    confirmPasswordReset: (token, pw, accessToken) =>
      demo.confirmPasswordReset(token, pw, accessToken),
    verifyEmail: (token) => demo.verifyEmail(token),
    resendVerification: (email) => demo.resendVerification(email),
    establishSessionFromTokens: (accessToken) => demo.establishSessionFromTokens(accessToken),
    changePassword: (c, n, t) => demo.changePassword(c, n, t),
    changeEmail: (e, t) => demo.changeEmail(e, t),
    listActiveSessions: (t) => demo.listActiveSessions(t),
    revokeSession: (id, t) => demo.revokeSession(id, t),
    softDeleteAccount: (t) => demo.softDeleteAccount(t),
    ...overrides,
  };
  const demoStacks = new InMemoryDemoStacksRepository();
  const demoAdmin = new InMemoryDemoAdminRepository(demo);
  const demoForum = new InMemoryDemoForumRepository(demo);

  return {
    mode: 'demo',
    authContract,
    profileRepository: demo,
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
      profileRepository: demo,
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
): Promise<void> {
  const app = createApiApp(container);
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

test('OAuth popup flow issues encrypted single-use handoffToken, exchanges it for HttpOnly cookies, and blocks replay', async () => {
  const container = buildContainer({
    async getGoogleAuthUrl(_redirectTo: string, pkceStorage?: OAuthPkceStorage) {
      pkceStorage?.setItem('sb-test-verifier', 'pkce-val-1');
      return 'https://accounts.example.com/o/oauth2/auth';
    },
    async exchangeOAuthCode(_code: string, pkceStorage?: OAuthPkceStorage) {
      assert.equal(pkceStorage?.getItem('sb-test-verifier'), 'pkce-val-1');
      return {
        user: {
          id: 'oauth-user-1',
          email: 'dev@yemendevs.org',
          username: 'yemen_dev',
          displayName: 'Yemen Dev',
          avatarUrl: null,
          isAdmin: false,
          emailVerified: true,
        },
        accessToken: 'secret-access-jwt-xyz',
        refreshToken: 'secret-refresh-token-xyz',
      };
    },
    async getCurrentUser(accessToken?: string) {
      if (accessToken !== 'secret-access-jwt-xyz') return null;
      return {
        id: 'oauth-user-1',
        email: 'dev@yemendevs.org',
        username: 'yemen_dev',
        displayName: 'Yemen Dev',
        avatarUrl: null,
        isAdmin: false,
        emailVerified: true,
      };
    },
  });

  await withServer(container, async (baseUrl) => {
    const startRes = await fetch(`${baseUrl}/api/auth/google?popup=1`, {
      redirect: 'manual',
      headers: {
        'X-Forwarded-Proto': 'https',
        'X-Forwarded-Host': 'preview.ais.example.run.app',
      },
    });
    assert.equal(startRes.status, 302);
    const pkcePair = startRes.headers
      .getSetCookie()
      .find((c) => c.startsWith('yd_pkce_state='))
      ?.split(';')[0];
    assert.ok(pkcePair);

    const cbRes = await fetch(`${baseUrl}/api/auth/callback?code=ok-code`, {
      redirect: 'manual',
      headers: {
        Cookie: pkcePair,
        'X-Forwarded-Proto': 'https',
      },
    });
    assert.equal(cbRes.status, 200);
    const html = await cbRes.text();
    assert.match(html, /ydc-oauth-handoff/);
    assert.doesNotMatch(html, /secret-access-jwt-xyz/);
    assert.doesNotMatch(html, /secret-refresh-token-xyz/);

    const match = html.match(/"handoffToken":"([^"]+)"/);
    assert.ok(match && match[1]);
    const handoffToken = match[1];

    // Valid first exchange sets cookies inside caller context
    const handoffRes = await fetch(`${baseUrl}/api/auth/oauth-handoff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-Proto': 'https',
      },
      body: JSON.stringify({ handoffToken }),
    });
    assert.equal(handoffRes.status, 200);
    const cookies = handoffRes.headers.getSetCookie();
    assert.ok(cookies.some((c) => c.startsWith('yd_session=secret-access-jwt-xyz')));
    assert.ok(cookies.some((c) => c.startsWith('yd_refresh=secret-refresh-token-xyz')));
    const handoffJson = (await handoffRes.json()) as { ok: boolean; data?: { user?: { id: string } } };
    assert.equal(handoffJson.ok, true);
    assert.equal(handoffJson.data?.user?.id, 'oauth-user-1');

    // Replay of the exact same handoffToken must fail with 401
    const replayRes = await fetch(`${baseUrl}/api/auth/oauth-handoff`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handoffToken }),
    });
    assert.equal(replayRes.status, 401);

    // Tampered handoffToken must fail with 401
    const tamperedRes = await fetch(`${baseUrl}/api/auth/oauth-handoff`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handoffToken: `${handoffToken}tamper` }),
    });
    assert.equal(tamperedRes.status, 401);
  });
});

test('Session exchange, email verification with session cookies, resend verification, and recovery accessToken password reset work end-to-end', async () => {
  let seenResendAppUrl = '';
  let seenVerifyType: string | undefined;
  let seenResetAccessToken: string | undefined;

  const container = buildContainer({
    async verifyEmail(_token: string, type?: 'signup' | 'email') {
      seenVerifyType = type;
      return {
        verified: true,
        user: {
          id: 'verified-u-1',
          email: 'verified@yemendevs.org',
          username: 'verified_dev',
          displayName: 'Verified Dev',
          avatarUrl: null,
          isAdmin: false,
          emailVerified: true,
        },
        accessToken: 'verified-access-token',
        refreshToken: 'verified-refresh-token',
      };
    },
    async resendVerification(email: string, appUrl?: string) {
      seenResendAppUrl = `${email}@${appUrl ?? ''}`;
      return { message: 'تم إرسال رابط التفعيل.' };
    },
    async establishSessionFromTokens(accessToken: string, refreshToken?: string) {
      if (accessToken !== 'hash-access-token-1234567890') {
        throw new Error('Invalid token');
      }
      return {
        user: {
          id: 'hash-user-1',
          email: 'hash@yemendevs.org',
          username: 'hash_dev',
          displayName: 'Hash Dev',
          avatarUrl: null,
          isAdmin: false,
          emailVerified: true,
        },
        accessToken,
        refreshToken: refreshToken ?? 'hash-refresh-token-1234567890',
      };
    },
    async confirmPasswordReset(_token: string, _pw: string, accessToken?: string) {
      seenResetAccessToken = accessToken;
    },
  });

  await withServer(container, async (baseUrl) => {
    const verifyRes = await fetch(`${baseUrl}/api/auth/verify-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'hash_abc_123', type: 'signup' }),
    });
    assert.equal(verifyRes.status, 200);
    assert.equal(seenVerifyType, 'signup');
    const verifyCookies = verifyRes.headers.getSetCookie();
    assert.ok(verifyCookies.some((c) => c.startsWith('yd_session=verified-access-token')));

    const resendRes = await fetch(`${baseUrl}/api/auth/resend-verification`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-Proto': 'https',
        'X-Forwarded-Host': 'yemen-devs.vercel.app',
      },
      body: JSON.stringify({ email: 'dev@yemendevs.org' }),
    });
    assert.equal(resendRes.status, 200);
    assert.equal(seenResendAppUrl, 'dev@yemendevs.org@https://yemen-devs.vercel.app');

    const exchangeRes = await fetch(`${baseUrl}/api/auth/session-exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accessToken: 'hash-access-token-1234567890',
        refreshToken: 'hash-refresh-token-1234567890',
      }),
    });
    assert.equal(exchangeRes.status, 200);
    assert.ok(
      exchangeRes.headers
        .getSetCookie()
        .some((c) => c.startsWith('yd_session=hash-access-token-1234567890')),
    );

    const resetRes = await fetch(`${baseUrl}/api/auth/reset-confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: 'recovery-session',
        accessToken: 'recovery-jwt-token-9999999999',
        password: 'NewStrongPassword2026!',
      }),
    });
    assert.equal(resetRes.status, 200);
    assert.equal(seenResetAccessToken, 'recovery-jwt-token-9999999999');
  });
});

test('Auth profile auto-sync SQL migration defines trigger and username RPC', () => {
  const migrationPath = path.resolve(
    process.cwd(),
    'supabase/migrations/20261209180000_auth_profile_auto_sync.sql',
  );
  assert.ok(fs.existsSync(migrationPath), 'Auth profile auto-sync migration file must exist');
  const sql = fs.readFileSync(migrationPath, 'utf8');
  assert.match(sql, /handle_new_auth_user/i);
  assert.match(sql, /on_auth_user_created_profile/i);
  assert.match(sql, /is_username_available/i);
  assert.match(sql, /SECURITY DEFINER/i);

  const fixTriggerPath = path.resolve(
    process.cwd(),
    'supabase/migrations/20261209190000_fix_profile_insert_trigger.sql',
  );
  assert.ok(fs.existsSync(fixTriggerPath), 'Profile insert trigger fix migration must exist');
  const fixSql = fs.readFileSync(fixTriggerPath, 'utf8');
  assert.match(fixSql, /sync_profile_admin_flag/i);
  assert.match(fixSql, /tg_op\s*=\s*'INSERT'/i);
});
