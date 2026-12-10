import assert from 'node:assert/strict';
import http from 'node:http';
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

function buildTestContainer(overrides?: Partial<IAuthContract>): ServerContainer {
  const demo = new InMemoryDemoAuthAdapter();
  const authContract: IAuthContract = {
    register: (data) => demo.register(data),
    login: (data) => demo.login(data),
    refreshSession: (token) => demo.refreshSession(token),
    getCurrentUser: (token) => demo.getCurrentUser(token),
    logout: (token) => demo.logout(token),
    requestPasswordReset: (email) => demo.requestPasswordReset(email),
    confirmPasswordReset: (token, pw) => demo.confirmPasswordReset(token, pw),
    verifyEmail: (token) => demo.verifyEmail(token),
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

test('HTTPS requests set SameSite=None, Secure, Partitioned, HttpOnly session cookies while HTTP sets SameSite=Lax', async () => {
  await withServer(buildTestContainer(), async (baseUrl) => {
    const httpsRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-Proto': 'https',
        'X-Forwarded-Host': 'preview.example.run.app',
      },
      body: JSON.stringify({
        email: 'demo@yemendevs.org',
        password: 'YemenDevsDemo2026!',
      }),
    });
    assert.equal(httpsRes.status, 200);
    const httpsCookies = httpsRes.headers.getSetCookie();
    const sessionCookie = httpsCookies.find((c) => c.startsWith('yd_session='));
    const refreshCookie = httpsCookies.find((c) => c.startsWith('yd_refresh='));
    assert.ok(sessionCookie);
    assert.ok(refreshCookie);
    assert.match(sessionCookie, /SameSite=None/i);
    assert.match(sessionCookie, /;\s*Secure/i);
    assert.match(sessionCookie, /;\s*Partitioned/i);
    assert.match(sessionCookie, /;\s*HttpOnly/i);
    assert.match(refreshCookie, /SameSite=None/i);
    assert.match(refreshCookie, /;\s*Secure/i);
    assert.match(refreshCookie, /;\s*Partitioned/i);

    const httpRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'demo@yemendevs.org',
        password: 'YemenDevsDemo2026!',
      }),
    });
    assert.equal(httpRes.status, 200);
    const httpCookies = httpRes.headers.getSetCookie();
    const httpSessionCookie = httpCookies.find((c) => c.startsWith('yd_session='));
    assert.ok(httpSessionCookie);
    assert.match(httpSessionCookie, /SameSite=Lax/i);
    assert.doesNotMatch(httpSessionCookie, /;\s*Secure/i);
    assert.doesNotMatch(httpSessionCookie, /;\s*Partitioned/i);
  });
});

test('CSRF Origin guard blocks cross-origin cookie-authenticated mutations and allows matching host Origin', async () => {
  await withServer(buildTestContainer(), async (baseUrl) => {
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'demo@yemendevs.org',
        password: 'YemenDevsDemo2026!',
      }),
    });
    const sessionPair = loginRes.headers
      .getSetCookie()
      .find((c) => c.startsWith('yd_session='))
      ?.split(';')[0];
    assert.ok(sessionPair);

    const evilRes = await fetch(`${baseUrl}/api/notifications/read-all`, {
      method: 'POST',
      headers: {
        Cookie: sessionPair,
        Origin: 'https://attacker.example',
      },
    });
    assert.equal(evilRes.status, 403);

    const validOriginRes = await fetch(`${baseUrl}/api/notifications/read-all`, {
      method: 'POST',
      headers: {
        Cookie: sessionPair,
        Origin: 'https://ais-preview.example.run.app',
        'X-Forwarded-Host': 'ais-preview.example.run.app',
        'X-Forwarded-Proto': 'https',
      },
    });
    assert.equal(validOriginRes.status, 200);
  });
});

test('PKCE OAuth flow signs yd_pkce_state cookie, preserves verifier on callback, and rejects tampered state', async () => {
  let capturedRedirectTo = '';
  let verifierFromCallback: string | null = null;

  const container = buildTestContainer({
    async getGoogleAuthUrl(redirectTo: string, pkceStorage?: OAuthPkceStorage) {
      capturedRedirectTo = redirectTo;
      pkceStorage?.setItem('sb-test-auth-token-code-verifier', 'verifier-secret-123');
      return 'https://accounts.example.com/auth?code_challenge=abc';
    },
    async exchangeOAuthCode(code: string, pkceStorage?: OAuthPkceStorage) {
      verifierFromCallback = pkceStorage?.getItem('sb-test-auth-token-code-verifier') ?? null;
      if (code !== 'valid-code' || verifierFromCallback !== 'verifier-secret-123') {
        throw new Error('Missing verifier');
      }
      return {
        user: {
          id: 'u-oauth',
          email: 'oauth@yemendevs.org',
          username: 'oauth_dev',
          displayName: 'OAuth Dev',
          avatarUrl: null,
          isAdmin: false,
          emailVerified: true,
        },
        accessToken: 'oauth-access-token',
        refreshToken: 'oauth-refresh-token',
      };
    },
  });

  await withServer(container, async (baseUrl) => {
    const startRes = await fetch(`${baseUrl}/api/auth/google`, {
      redirect: 'manual',
      headers: {
        'X-Forwarded-Proto': 'https',
        'X-Forwarded-Host': 'ais-shared.example.run.app',
      },
    });
    assert.equal(startRes.status, 302);
    assert.equal(capturedRedirectTo, 'https://ais-shared.example.run.app/api/auth/callback');

    const pkceCookie = startRes.headers
      .getSetCookie()
      .find((c) => c.startsWith('yd_pkce_state='));
    assert.ok(pkceCookie);
    assert.match(pkceCookie, /HttpOnly/i);
    const pkcePair = pkceCookie.split(';')[0];

    // Tampered PKCE cookie should fail exchange cleanly and redirect to /login?oauth=error
    const tamperedPair = `${pkcePair}tampered`;
    const tamperedRes = await fetch(`${baseUrl}/api/auth/callback?code=valid-code`, {
      redirect: 'manual',
      headers: { Cookie: tamperedPair },
    });
    assert.equal(tamperedRes.status, 302);
    assert.ok(tamperedRes.headers.get('location')?.startsWith('/login?oauth=error'));

    // Valid signed PKCE cookie restores verifier and sets session cookies
    const okRes = await fetch(`${baseUrl}/api/auth/callback?code=valid-code`, {
      redirect: 'manual',
      headers: {
        Cookie: pkcePair,
        'X-Forwarded-Proto': 'https',
      },
    });
    assert.equal(okRes.status, 302);
    assert.equal(okRes.headers.get('location'), '/settings/profile');
    assert.equal(verifierFromCallback, 'verifier-secret-123');
    const callbackCookies = okRes.headers.getSetCookie();
    assert.ok(callbackCookies.some((c) => c.startsWith('yd_session=oauth-access-token')));
    assert.ok(callbackCookies.some((c) => c.startsWith('yd_refresh=oauth-refresh-token')));
  });
});

test('Auto-confirmed signup sets session cookies immediately and unconfirmed login error message is preserved', async () => {
  const container = buildTestContainer({
    async register(data) {
      return {
        user: {
          id: 'u-auto',
          email: data.email,
          username: data.username,
          displayName: data.displayName,
          avatarUrl: null,
          isAdmin: false,
          emailVerified: true,
        },
        requiresEmailVerification: false,
        accessToken: 'signup-access',
        refreshToken: 'signup-refresh',
      };
    },
    async login() {
      throw new Error('يرجى تأكيد بريدك الإلكتروني عبر الرابط المرسل إليك قبل تسجيل الدخول.');
    },
  });

  await withServer(container, async (baseUrl) => {
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-Proto': 'https',
      },
      body: JSON.stringify({
        email: 'newdev@yemendevs.org',
        password: 'StrongPassword2026!',
        username: 'new_yemeni_dev',
        displayName: 'مطور جديد',
      }),
    });
    assert.equal(regRes.status, 201);
    const cookies = regRes.headers.getSetCookie();
    assert.ok(cookies.some((c) => c.startsWith('yd_session=signup-access')));
    assert.ok(cookies.some((c) => c.startsWith('yd_refresh=signup-refresh')));

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'newdev@yemendevs.org',
        password: 'StrongPassword2026!',
      }),
    });
    assert.equal(loginRes.status, 401);
    const body = (await loginRes.json()) as { error?: string };
    assert.match(body.error ?? '', /تأكيد بريدك الإلكتروني/);
  });
});
