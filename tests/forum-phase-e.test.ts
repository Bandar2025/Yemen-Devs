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
import {
  parseMarkdownBlocks,
  toCommunityPost,
  type CommunityPost,
  type DeveloperProject,
} from '../src/layers/08-domain';
import {
  extractPopularFeedTags,
  filterSavedProjects,
  sortAndFilterFeedPosts,
} from '../src/layers/09-business-rules';
import {
  createCommentSchema,
  createPostSchema,
  postListQuerySchema,
  reactionMutationSchema,
  updatePostSchema,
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

test('Phase E Zod schemas validate post, comment, reaction, and query payloads', () => {
  const validPost = createPostSchema.safeParse({
    type: 'question',
    title: 'How to handle RLS cleanly with Express BFF?',
    bodyMd: 'Sharing our implementation of JWT forwarding into Supabase queries.',
    tags: ['#Supabase', 'RLS'],
  });
  assert.equal(validPost.success, true);
  if (validPost.success) {
    assert.deepEqual(validPost.data.tags, ['Supabase', 'RLS']);
  }

  const shortPost = createPostSchema.safeParse({
    type: 'idea',
    title: 'Hi',
    bodyMd: 'Too short',
  });
  assert.equal(shortPost.success, false);

  const emptyPatch = updatePostSchema.safeParse({});
  assert.equal(emptyPatch.success, false);

  const validComment = createCommentSchema.safeParse({ bodyMd: 'حلك عملي وممتاز!' });
  assert.equal(validComment.success, true);

  const validReaction = reactionMutationSchema.safeParse({
    targetType: 'post',
    targetId: 'post-demo-1',
    kind: 'like',
  });
  assert.equal(validReaction.success, true);

  const query = postListQuerySchema.safeParse({ limit: '10', offset: '0' });
  assert.equal(query.success, true);
});

test('Safe Markdown parser neutralizes javascript: links while keeping safe https links', () => {
  const blocks = parseMarkdownBlocks(
    'Visit [Safe](https://yemendevs.org) and [Blocked](javascript:alert(1))',
  );
  assert.equal(blocks.length, 1);
  const first = blocks[0];
  assert.equal(first.type, 'paragraph');
  if (first.type === 'paragraph') {
    const links = first.spans.filter((s) => s.type === 'link');
    assert.equal(links.length, 1);
    assert.equal(links[0].type === 'link' ? links[0].href : '', 'https://yemendevs.org');
  }
});

test('Express BFF /api/posts, /comments, and /reactions enforce requireAuth and persist data', async () => {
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
    // 1. Public GET /api/posts succeeds with pagination (10 per page)
    const listRes = await fetch(`${baseUrl}/api/posts?limit=10&offset=0`);
    assert.equal(listRes.status, 200);
    const listJson = (await listRes.json()) as {
      ok: boolean;
      data: { items: readonly { id: string }[]; total: number; hasMore: boolean };
    };
    assert.equal(listJson.ok, true);
    assert.ok(listJson.data.items.length > 0);
    assert.ok(listJson.data.items.length <= 10);

    // 2. Unauthenticated write endpoints are rejected with 401
    const guestPostRes = await fetch(`${baseUrl}/api/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'discussion',
        title: 'Unauthenticated attempt',
        bodyMd: 'Guests should be gated at write boundary and prompted to sign in.',
      }),
    });
    assert.equal(guestPostRes.status, 401);

    const guestReactionRes = await fetch(`${baseUrl}/api/reactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetType: 'post', targetId: 'post-demo-1', kind: 'like' }),
    });
    assert.equal(guestReactionRes.status, 401);

    // 3. Authenticate with Demo user credentials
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
    assert.ok(sessionMatch, 'Expected yd_session cookie on login');
    const cookieHeader = `yd_session=${sessionMatch[1]}`;

    // 4. Create a post while authenticated
    const createRes = await fetch(`${baseUrl}/api/posts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader,
      },
      body: JSON.stringify({
        type: 'discussion',
        title: 'بنية الـ 14 طبقة في تطبيقات TypeScript الحديثة',
        bodyMd: 'تجربة عملية لفصل العقود عن طبقة التقديم والتخزين مع RLS.',
        tags: ['TypeScript', 'Architecture'],
      }),
    });
    assert.equal(createRes.status, 201);
    const createJson = (await createRes.json()) as { ok: boolean; data: { id: string; title: string } };
    assert.equal(createJson.ok, true);
    const createdPostId = createJson.data.id;

    // 5. Add a comment to the newly created post
    const commentRes = await fetch(`${baseUrl}/api/posts/${createdPostId}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader,
      },
      body: JSON.stringify({ bodyMd: 'مقال رائع، شكرًا لمشاركة التجربة!' }),
    });
    assert.equal(commentRes.status, 201);

    // 6. Toggle like reaction & verify reflected in GET /api/posts
    const reactRes = await fetch(`${baseUrl}/api/reactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader,
      },
      body: JSON.stringify({ targetType: 'post', targetId: createdPostId, kind: 'like' }),
    });
    assert.equal(reactRes.status, 200);

    const refreshedRes = await fetch(`${baseUrl}/api/posts?limit=10&offset=0`, {
      headers: { Cookie: cookieHeader },
    });
    const refreshedJson = (await refreshedRes.json()) as {
      ok: boolean;
      data: {
        items: readonly {
          id: string;
          likesCount: number;
          commentsCount: number;
          likedByMe: boolean;
        }[];
      };
    };
    const found = refreshedJson.data.items.find((p) => p.id === createdPostId);
    assert.ok(found);
    assert.equal(found.likedByMe, true);
    assert.equal(found.likesCount, 1);
    assert.equal(found.commentsCount, 1);
    assert.equal(toCommunityPost(found as never).id, createdPostId);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('Home Feed bookmark filter isolates bookmarked discussions/posts and saved projects with search', () => {
  const samplePosts: CommunityPost[] = [
    {
      id: 'p-feed-1',
      kind: 'feed',
      authorId: 'm-1',
      title: 'Clean TypeScript Layers',
      excerpt: 'Layered architecture patterns.',
      body: 'Layered architecture patterns in detail.',
      tags: ['TypeScript'],
      categoryAr: 'معمارية',
      categoryEn: 'Architecture',
      createdAtLabelAr: 'الآن',
      createdAtLabelEn: 'Just now',
      createdAtIso: '2026-12-08T10:00:00Z',
      likesCount: 4,
      commentsCount: 1,
      readMinutes: 3,
      origin: 'demo-seed',
    },
    {
      id: 'p-disc-2',
      kind: 'discussion',
      authorId: 'm-1',
      title: 'Supabase RLS Policy Trade-offs',
      excerpt: 'Comparing JWT forwarding vs service role.',
      body: 'Comparing JWT forwarding vs service role.',
      tags: ['Supabase', 'Security'],
      categoryAr: 'قواعد البيانات',
      categoryEn: 'Databases',
      createdAtLabelAr: 'منذ ساعة',
      createdAtLabelEn: '1h ago',
      createdAtIso: '2026-12-08T09:00:00Z',
      likesCount: 9,
      commentsCount: 5,
      readMinutes: 4,
      origin: 'demo-seed',
    },
  ];

  const sampleProjects: DeveloperProject[] = [
    {
      id: 'proj-1',
      name: 'Atlas UI Kit',
      summaryAr: 'مكتبة واجهات عربية RTL-first',
      summaryEn: 'RTL-first Arabic UI toolkit',
      stack: ['React', 'Tailwind'],
      maturity: 'open-source',
      ownerId: 'm-1',
      repoUrl: 'https://github.com/example/atlas',
      starsCount: 42,
      contributorsNeeded: [],
      origin: 'demo-seed',
    },
    {
      id: 'proj-2',
      name: 'CLI Deployer',
      summaryAr: 'أداة نشر سريعة',
      summaryEn: 'Fast CLI deployment tool',
      stack: ['Node.js', 'TypeScript'],
      maturity: 'prototype',
      ownerId: 'm-1',
      repoUrl: 'https://github.com/example/cli',
      starsCount: 15,
      contributorsNeeded: [],
      origin: 'demo-seed',
    },
  ];

  const bookmarkedIds = new Set(['p-disc-2', 'proj-1']);

  const filteredPosts = sortAndFilterFeedPosts({
    posts: samplePosts,
    membersById: new Map(),
    tab: 'latest',
    query: '',
    likedPostIds: new Set(),
    extraCommentsByPost: new Map(),
    bookmarkedIds,
    bookmarkedOnly: true,
  });
  assert.deepEqual(
    filteredPosts.map((p) => p.id),
    ['p-disc-2'],
  );

  const searchedSavedPosts = sortAndFilterFeedPosts({
    posts: samplePosts,
    membersById: new Map(),
    tab: 'latest',
    query: 'Supabase',
    likedPostIds: new Set(),
    extraCommentsByPost: new Map(),
    bookmarkedIds,
    bookmarkedOnly: true,
  });
  assert.equal(searchedSavedPosts.length, 1);

  const savedProjects = filterSavedProjects({
    projects: sampleProjects,
    bookmarkedIds,
    query: '',
  });
  assert.deepEqual(
    savedProjects.map((p) => p.id),
    ['proj-1'],
  );

  const searchedSavedProjects = filterSavedProjects({
    projects: sampleProjects,
    bookmarkedIds,
    query: 'Tailwind',
  });
  assert.deepEqual(
    searchedSavedProjects.map((p) => p.id),
    ['proj-1'],
  );

  const unmatchedSavedProjects = filterSavedProjects({
    projects: sampleProjects,
    bookmarkedIds,
    query: 'Node.js',
  });
  assert.equal(unmatchedSavedProjects.length, 0);
});

test('Tag filter bar helpers extract popular tags and filter Home Feed posts by tag', () => {
  const samplePosts: CommunityPost[] = [
    {
      id: 'p-1',
      kind: 'feed',
      authorId: 'm-1',
      title: 'TypeScript Patterns',
      excerpt: 'Strict layering',
      body: 'Strict layering in TypeScript.',
      tags: ['#TypeScript', 'typescript', 'React'],
      categoryAr: 'تقنية',
      categoryEn: 'Tech',
      createdAtLabelAr: 'الآن',
      createdAtLabelEn: 'Just now',
      createdAtIso: '2026-12-08T12:00:00Z',
      likesCount: 5,
      commentsCount: 2,
      readMinutes: 3,
      origin: 'demo-seed',
    },
    {
      id: 'p-2',
      kind: 'question',
      authorId: 'm-1',
      title: 'Supabase RLS with TypeScript',
      excerpt: 'Row level security setup',
      body: 'How to structure Supabase RLS policies.',
      tags: ['Supabase', 'TypeScript'],
      categoryAr: 'قواعد البيانات',
      categoryEn: 'Databases',
      createdAtLabelAr: 'منذ ساعة',
      createdAtLabelEn: '1h ago',
      createdAtIso: '2026-12-08T11:00:00Z',
      likesCount: 8,
      commentsCount: 4,
      readMinutes: 4,
      origin: 'demo-seed',
    },
    {
      id: 'p-3',
      kind: 'discussion',
      authorId: 'm-1',
      title: 'Tailwind RTL Logical Properties',
      excerpt: 'Logical CSS spacing',
      body: 'Use ms-, me-, start-, and end- for RTL layouts.',
      tags: ['Tailwind', 'React'],
      categoryAr: 'تصميم',
      categoryEn: 'Design',
      createdAtLabelAr: 'منذ ساعتين',
      createdAtLabelEn: '2h ago',
      createdAtIso: '2026-12-08T10:00:00Z',
      likesCount: 6,
      commentsCount: 3,
      readMinutes: 2,
      origin: 'demo-seed',
    },
  ];

  const popularTags = extractPopularFeedTags(samplePosts, 10);
  assert.equal(popularTags[0]?.tag, 'React');
  assert.equal(popularTags[0]?.count, 2);
  assert.equal(popularTags[1]?.tag, 'TypeScript');
  assert.equal(popularTags[1]?.count, 2);
  assert.equal(popularTags[2]?.tag, 'Supabase');
  assert.equal(popularTags[2]?.count, 1);

  const byTagWithHash = sortAndFilterFeedPosts({
    posts: samplePosts,
    membersById: new Map(),
    tab: 'latest',
    query: '',
    likedPostIds: new Set(),
    extraCommentsByPost: new Map(),
    tag: '#supabase',
  });
  assert.deepEqual(
    byTagWithHash.map((p) => p.id),
    ['p-2'],
  );

  const allTags = sortAndFilterFeedPosts({
    posts: samplePosts,
    membersById: new Map(),
    tab: 'latest',
    query: '',
    likedPostIds: new Set(),
    extraCommentsByPost: new Map(),
    tag: 'all',
  });
  assert.equal(allTags.length, 3);
});

test('SQL migration defines posts, comments, reactions, tags, and post_tags with complete RLS', () => {
  const migrationPath = path.resolve(
    process.cwd(),
    'supabase/migrations/20261209_forum_posts_comments_reactions_rls.sql',
  );
  const sql = fs.readFileSync(migrationPath, 'utf8');

  for (const table of ['posts', 'comments', 'reactions', 'tags', 'post_tags']) {
    assert.match(sql, new RegExp(`create table if not exists public\\.${table}\\b`));
    assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security;`));
    for (const op of ['select', 'insert', 'update', 'delete']) {
      assert.match(
        sql,
        new RegExp(`on public\\.${table}\\s+for ${op}\\b`, 'i'),
        `Missing ${op.toUpperCase()} RLS policy on public.${table}`,
      );
    }
  }

  assert.match(sql, /create or replace function public\.is_active_forum_user\(\)/);
  assert.match(sql, /create or replace function public\.guard_post_immutable_fields\(\)/);
  assert.match(sql, /create or replace function public\.guard_comment_fields\(\)/);
});


