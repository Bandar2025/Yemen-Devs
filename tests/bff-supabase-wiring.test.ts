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
import {
  InMemoryDemoAdminRepository,
  InMemoryDemoAuthAdapter,
  InMemoryDemoForumRepository,
  InMemoryDemoStacksRepository,
  SupabaseCommentRepository,
  SupabasePostRepository,
  SupabaseProfileRepository,
} from '../src/layers/12-data-adapters/server';
import { LocalStorageBioDraftAdapter } from '../src/layers/13-persistence';
import type { ServerContainer } from '../src/serverCompositionRoot';

function buildDemoServerContainer(opts?: {
  onRoleLookup?: (userId: string, accessToken?: string) => void;
}): ServerContainer {
  const demo = new InMemoryDemoAuthAdapter();
  const demoStacks = new InMemoryDemoStacksRepository();
  const demoAdmin = new InMemoryDemoAdminRepository(demo);
  const demoForum = new InMemoryDemoForumRepository(demo);

  const originalGetRole = demoAdmin.getRoleByUserId.bind(demoAdmin);
  demoAdmin.getRoleByUserId = async (userId: string, accessToken?: string) => {
    opts?.onRoleLookup?.(userId, accessToken);
    return originalGetRole(userId, accessToken);
  };

  return {
    mode: 'demo',
    authContract: demo,
    profileRepository: demo,
    notificationRepository: demo,
    stacksRepository: demoStacks,
    challengeRepository: demoStacks,
    adminRepository: demoAdmin,
    postRepository: demoForum,
    commentRepository: demoForum,
    reactionRepository: demoForum,
    auditLogger: demo,
    authUseCases: new AuthUseCases({ authContract: demo, auditLogger: demo }),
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

test('Express BFF /api/posts/:id, /api/profiles, and role accessToken wiring work end-to-end', async () => {
  const roleLookups: Array<{ userId: string; hasAccessToken: boolean }> = [];
  const container = buildDemoServerContainer({
    onRoleLookup: (userId, accessToken) => {
      roleLookups.push({ userId, hasAccessToken: Boolean(accessToken) });
    },
  });
  const app = createApiApp(container);
  const server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. GET /api/profiles lists public profiles without exposing emails
    const profilesRes = await fetch(`${baseUrl}/api/profiles?limit=10&offset=0`);
    assert.equal(profilesRes.status, 200);
    const profilesJson = (await profilesRes.json()) as {
      ok: boolean;
      data: { items: Array<{ id: string; username: string; email: string; isPublic: boolean }> };
    };
    assert.equal(profilesJson.ok, true);
    assert.ok(profilesJson.data.items.length > 0);
    for (const profile of profilesJson.data.items) {
      assert.equal(profile.isPublic, true);
      assert.equal(profile.email, '');
    }

    // 2. Invalid query params on /api/profiles return 400
    const badProfilesRes = await fetch(`${baseUrl}/api/profiles?limit=999`);
    assert.equal(badProfilesRes.status, 400);

    // 3. GET /api/posts/:id returns post when found, 404 when absent, 400 on invalid ID
    const listRes = await fetch(`${baseUrl}/api/posts?limit=1&offset=0`);
    const listJson = (await listRes.json()) as {
      ok: boolean;
      data: { items: Array<{ id: string; title: string }> };
    };
    const firstId = listJson.data.items[0]?.id;
    assert.ok(firstId);

    const singleRes = await fetch(`${baseUrl}/api/posts/${firstId}`);
    assert.equal(singleRes.status, 200);
    const singleJson = (await singleRes.json()) as { ok: boolean; data: { id: string; title: string } };
    assert.equal(singleJson.ok, true);
    assert.equal(singleJson.data.id, firstId);

    const missingRes = await fetch(`${baseUrl}/api/posts/nonexistent-post-id-999`);
    assert.equal(missingRes.status, 404);

    const badIdRes = await fetch(`${baseUrl}/api/posts/bad$id!`);
    assert.equal(badIdRes.status, 400);

    // 4. Login & /api/auth/me forward accessToken to adminRepository.getRoleByUserId
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'demo@yemendevs.org',
        password: 'YemenDevsDemo2026!',
      }),
    });
    assert.equal(loginRes.status, 200);
    const setCookie = loginRes.headers.get('set-cookie') || '';
    const sessionMatch = setCookie.match(/yd_session=([^;]+)/);
    assert.ok(sessionMatch);

    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: `yd_session=${sessionMatch[1]}` },
    });
    assert.equal(meRes.status, 200);
    assert.ok(roleLookups.length >= 2);
    assert.equal(roleLookups[0]?.hasAccessToken, true);
    assert.equal(roleLookups[1]?.hasAccessToken, true);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('Supabase repositories guard against non-UUID IDs cleanly without throwing 22P02', async () => {
  const dummyConfig = {
    url: 'https://example.supabase.co',
    anonKey: 'anon-key-placeholder',
    serviceRoleKey: 'service-key-placeholder',
  };

  const postRepo = new SupabasePostRepository(dummyConfig);
  const commentRepo = new SupabaseCommentRepository(dummyConfig);
  const profileRepo = new SupabaseProfileRepository(dummyConfig);

  assert.equal(await postRepo.getPostById('post-demo-1'), null);
  assert.deepEqual(await commentRepo.listCommentsByPostId('post-demo-1'), []);
  assert.equal(await profileRepo.getById('demo-user-1'), null);
});
