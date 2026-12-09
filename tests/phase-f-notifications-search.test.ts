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
import type { NotificationItem } from '../src/layers/08-domain';
import {
  countUnreadNotifications,
  filterNotifications,
} from '../src/layers/09-business-rules';
import {
  createNotificationSchema,
  globalSearchQuerySchema,
} from '../src/layers/10-validation';
import {
  InMemoryDemoAdminRepository,
  InMemoryDemoAuthAdapter,
  InMemoryDemoForumRepository,
  InMemoryDemoStacksRepository,
} from '../src/layers/12-data-adapters/server';
import { LocalStorageBioDraftAdapter } from '../src/layers/13-persistence';
import type { ServerContainer } from '../src/serverCompositionRoot';

function buildDemoServerContainer(): ServerContainer {
  const demo = new InMemoryDemoAuthAdapter();
  const demoStacks = new InMemoryDemoStacksRepository();
  const demoAdmin = new InMemoryDemoAdminRepository(demo);
  const demoForum = new InMemoryDemoForumRepository(demo);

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

test('Phase F SQL migration defines notifications triggers, strict recipient RLS, and search indexes', () => {
  const migrationPath = path.resolve(
    process.cwd(),
    'supabase/migrations/20261209120000_notifications_triggers_and_search.sql',
  );
  const sql = fs.readFileSync(migrationPath, 'utf8');

  assert.match(sql, /add column if not exists reference_id/i);
  assert.match(sql, /add column if not exists is_read/i);
  assert.match(sql, /'like'/);
  assert.match(sql, /recipient_id = auth\.uid\(\)/i);
  assert.match(sql, /create trigger trg_notify_on_forum_comment/i);
  assert.match(sql, /after insert on public\.comments/i);
  assert.match(sql, /create trigger trg_notify_on_forum_like/i);
  assert.match(sql, /after insert on public\.reactions/i);
  assert.match(sql, /posts_fts_search_idx/i);
  assert.match(sql, /profiles_public_search_idx/i);
});

test('Phase F Zod schemas validate like notifications and global search queries', () => {
  const likeNotif = createNotificationSchema.safeParse({
    recipientUsername: 'yemeni_dev',
    type: 'like',
    titleAr: 'أعجب مطور بمنشورك',
    titleEn: 'Someone liked your post',
    bodyAr: 'أُعجب بمشاركتك في الملتقى',
    bodyEn: 'Liked your post in the forum',
    targetType: 'post',
    targetId: 'post-demo-1',
  });
  assert.equal(likeNotif.success, true);

  const validSearch = globalSearchQuerySchema.safeParse({ q: 'TypeScript', limit: '8' });
  assert.equal(validSearch.success, true);
  if (validSearch.success) {
    assert.equal(validSearch.data.q, 'TypeScript');
    assert.equal(validSearch.data.limit, 8);
  }

  const emptySearch = globalSearchQuerySchema.safeParse({ q: '   ' });
  assert.equal(emptySearch.success, false);
});

test('Notification unread count and filter respect both readAt and isRead fields', () => {
  const items: NotificationItem[] = [
    {
      id: 'n-1',
      recipientId: 'u-1',
      actorId: 'u-2',
      actorName: 'طارق',
      actorUsername: 'tariq',
      type: 'like',
      titleAr: 'إعجاب',
      titleEn: 'Like',
      bodyAr: 'أعجب بمنشورك',
      bodyEn: 'Liked your post',
      targetType: 'post',
      targetId: 'p-1',
      referenceId: 'p-1',
      isRead: false,
      readAt: null,
      createdAt: '2026-12-09T10:00:00.000Z',
      origin: 'supabase-session',
    },
    {
      id: 'n-2',
      recipientId: 'u-1',
      actorId: 'u-3',
      actorName: 'سارة',
      actorUsername: 'sara',
      type: 'comment',
      titleAr: 'تعليق',
      titleEn: 'Comment',
      bodyAr: 'علّق على منشورك',
      bodyEn: 'Commented on your post',
      targetType: 'post',
      targetId: 'p-2',
      referenceId: 'p-2',
      isRead: true,
      readAt: null,
      createdAt: '2026-12-09T09:00:00.000Z',
      origin: 'supabase-session',
    },
  ];

  assert.equal(countUnreadNotifications(items), 1);
  assert.deepEqual(
    filterNotifications(items, 'unread').map((i) => i.id),
    ['n-1'],
  );
});

test('Express BFF /api/notifications and /api/search + /api/profiles/search enforce auth, Zod, and privacy', async () => {
  const container = buildDemoServerContainer();
  const app = createApiApp(container);
  const server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Notifications require authentication
    const unauthNotifs = await fetch(`${baseUrl}/api/notifications`);
    assert.equal(unauthNotifs.status, 401);

    const unauthReadAll = await fetch(`${baseUrl}/api/notifications/read-all`, { method: 'POST' });
    assert.equal(unauthReadAll.status, 401);

    // 2. Empty search query rejected by Zod (400)
    const badSearch = await fetch(`${baseUrl}/api/search?q=`);
    assert.equal(badSearch.status, 400);

    const badProfileSearch = await fetch(`${baseUrl}/api/profiles/search?q=`);
    assert.equal(badProfileSearch.status, 400);

    // 3. Public live search finds public posts & profiles while hiding private profiles and emails
    const searchRes = await fetch(`${baseUrl}/api/search?q=Yemen`);
    assert.equal(searchRes.status, 200);
    const searchJson = (await searchRes.json()) as {
      ok: boolean;
      data: {
        posts: readonly { id: string; title: string }[];
        profiles: readonly { username: string; email: string }[];
      };
    };
    assert.equal(searchJson.ok, true);
    assert.ok(searchJson.data.posts.length > 0 || searchJson.data.profiles.length > 0);

    const privateSearchRes = await fetch(`${baseUrl}/api/profiles/search?q=private_dev`);
    assert.equal(privateSearchRes.status, 200);
    const privateSearchJson = (await privateSearchRes.json()) as {
      ok: boolean;
      data: { items: readonly { username: string }[] };
    };
    assert.equal(privateSearchJson.data.items.length, 0);

    const publicMemberSearch = await fetch(`${baseUrl}/api/profiles/search?q=yemeni_dev`);
    assert.equal(publicMemberSearch.status, 200);
    const publicMemberJson = (await publicMemberSearch.json()) as {
      ok: boolean;
      data: { items: readonly { username: string; email: string }[] };
    };
    assert.equal(publicMemberJson.data.items.length, 1);
    assert.equal(publicMemberJson.data.items[0].username, 'yemeni_dev');
    assert.equal(publicMemberJson.data.items[0].email, '');

    // 4. Authenticated notifications list, mark-one read, and read-all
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
    assert.ok(sessionMatch, 'Expected yd_session cookie');
    const cookieHeader = `yd_session=${sessionMatch[1]}`;

    const listNotifs = await fetch(`${baseUrl}/api/notifications`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(listNotifs.status, 200);
    const listNotifsJson = (await listNotifs.json()) as {
      ok: boolean;
      data: { items: readonly { id: string }[]; unreadCount: number };
    };
    assert.equal(listNotifsJson.ok, true);
    assert.ok(listNotifsJson.data.items.length > 0);

    const targetNotifId = listNotifsJson.data.items[0].id;
    const patchRes = await fetch(`${baseUrl}/api/notifications/${targetNotifId}/read`, {
      method: 'PATCH',
      headers: { Cookie: cookieHeader },
    });
    assert.equal(patchRes.status, 200);

    const readAllRes = await fetch(`${baseUrl}/api/notifications/read-all`, {
      method: 'POST',
      headers: { Cookie: cookieHeader },
    });
    assert.equal(readAllRes.status, 200);
    const readAllJson = (await readAllRes.json()) as {
      ok: boolean;
      data: { updatedCount: number };
    };
    assert.equal(readAllJson.ok, true);
    assert.equal(typeof readAllJson.data.updatedCount, 'number');

    const afterReadAll = await fetch(`${baseUrl}/api/notifications`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(afterReadAll.status, 200);
    const afterReadAllJson = (await afterReadAll.json()) as {
      ok: boolean;
      data: { unreadCount: number };
    };
    assert.equal(afterReadAllJson.data.unreadCount, 0);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
