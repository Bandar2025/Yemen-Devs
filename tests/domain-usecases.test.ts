import assert from 'node:assert/strict';
import test from 'node:test';
import { DemoAccessBoundaryAdapter } from '../src/layers/06-auth-boundary';
import { CommunityUseCases, NotificationUseCases } from '../src/layers/07-application';
import type { StoredComposerDraft } from '../src/layers/08-domain';
import type { IDraftStorageContract } from '../src/layers/11-repository-contracts';
import {
  aiMentorQuerySchema,
  developerNoteSchema,
  isSafeHttpsUrl,
  projectCreateSchema,
  validateCommentBody,
  validatePostDraft,
} from '../src/layers/10-validation';
import { DemoCommunityAdapter, DemoNotificationAdapter } from '../src/layers/12-data-adapters';

class InMemoryDraftStorage implements IDraftStorageContract {
  private current: StoredComposerDraft | null = null;

  loadDraft(): StoredComposerDraft | null {
    return this.current;
  }

  saveDraft(draft: Omit<StoredComposerDraft, 'updatedAt'>): void {
    this.current = {
      ...draft,
      updatedAt: '2026-11-29T00:00:00.000Z',
    };
  }

  clearDraft(): void {
    this.current = null;
  }
}

function createTestUseCases() {
  const draftStorage = new InMemoryDraftStorage();
  const useCases = new CommunityUseCases({
    repository: new DemoCommunityAdapter(),
    draftStorage,
    accessBoundary: new DemoAccessBoundaryAdapter(),
  });
  return { useCases, draftStorage };
}

test('Access boundary honestly identifies Phase 1 Demo Preview without fake auth or DB', () => {
  const { useCases } = createTestUseCases();
  const boundary = useCases.getAccessBoundary();

  assert.equal(boundary.mode, 'phase-1-demo-preview');
  assert.equal(boundary.isAuthenticated, false);
  assert.equal(boundary.canPersistToServer, false);
  assert.match(boundary.noticeAr, /لا توجد مصادقة أو اتصال بقاعدة بيانات/);
  assert.match(boundary.noticeEn, /Authentication and database persistence are not active/);
});

test('Snapshot clearly marks demo-seed origin across entities', () => {
  const { useCases } = createTestUseCases();
  const snapshot = useCases.getInitialSnapshot();

  assert.equal(snapshot.sourceMode, 'phase-1-demo-seed');
  assert.ok(snapshot.posts.every((p) => p.origin === 'demo-seed'));
  assert.ok(snapshot.comments.every((c) => c.origin === 'demo-seed'));
  assert.ok(snapshot.members.every((m) => m.origin === 'demo-seed'));
});

test('Validation rejects short titles, unsafe URLs, and short comments', () => {
  const badPost = validatePostDraft({
    kind: 'feed',
    title: 'قصير',
    body: 'محتوى قصير',
    tagsRaw: '',
  });
  assert.equal(badPost.ok, false);
  assert.ok(badPost.errors.length >= 2);

  const badComment = validateCommentBody('ok');
  assert.equal(badComment.ok, false);

  assert.equal(isSafeHttpsUrl('https://postgresql.org'), true);
  assert.equal(isSafeHttpsUrl('javascript:alert(1)'), false);
});

test('Local post & comment creation marks origin as local-session and clears draft storage', () => {
  const { useCases, draftStorage } = createTestUseCases();

  useCases.persistDraft({
    kind: 'question',
    title: 'مسودة مؤقتة',
    body: 'محتوى مسودة تجريبية قبل الإرسال المحلي',
    tagsRaw: 'TypeScript',
  });
  assert.ok(useCases.loadSavedDraft());

  const created = useCases.createLocalDemoPost({
    kind: 'question',
    title: 'كيف نضبط اختبارات الطبقات الأربع عشرة في TypeScript؟',
    body: 'نريد التحقق من عدم تسرب استيراد React أو Express داخل طبقة Domain.',
    tagsRaw: 'TypeScript, Architecture',
    environmentStack: 'Node 22 · tsx',
  });

  assert.equal(created.ok, true);
  assert.ok(created.value);
  assert.equal(created.value.origin, 'local-session');
  assert.match(created.value.createdAtLabelAr, /معاينة محلية|الآن/);
  assert.match(created.value.createdAtLabelEn, /local preview|now/i);
  assert.equal(draftStorage.loadDraft(), null);

  const comment = useCases.createLocalDemoComment(
    created.value.id,
    'تعليق تجريبي واضح بأنه محلي في الجلسة.',
  );
  assert.equal(comment.ok, true);
  assert.ok(comment.value);
  assert.equal(comment.value.origin, 'local-session');
  assert.match(comment.value.createdAtLabel, /محلي|الآن/);
});

test('Home feed query supports all, latest, following, active, questions, projects, tag filter, and search', () => {
  const { useCases } = createTestUseCases();
  const snap = useCases.getInitialSnapshot();

  const allPosts = useCases.queryHomeFeed({
    allPosts: snap.posts,
    tab: 'all',
    query: '',
    likedPostIds: new Set(),
    extraCommentsByPost: new Map(),
  });
  assert.equal(allPosts.length, snap.posts.length);

  const followingPosts = useCases.queryHomeFeed({
    allPosts: snap.posts,
    tab: 'following',
    query: '',
    likedPostIds: new Set(),
    extraCommentsByPost: new Map(),
  });
  assert.ok(followingPosts.length > 0);
  assert.ok(followingPosts.length < snap.posts.length);

  const activePosts = useCases.queryHomeFeed({
    allPosts: snap.posts,
    tab: 'active',
    query: '',
    likedPostIds: new Set(),
    extraCommentsByPost: new Map(),
  });
  assert.ok(activePosts[0].likesCount >= activePosts[activePosts.length - 1].likesCount);

  const questionPosts = useCases.queryHomeFeed({
    allPosts: snap.posts,
    tab: 'questions',
    query: '',
    likedPostIds: new Set(),
    extraCommentsByPost: new Map(),
  });
  assert.ok(questionPosts.length >= 1);
  assert.ok(questionPosts.every((p) => p.kind === 'question'));

  const projectPosts = useCases.queryHomeFeed({
    allPosts: snap.posts,
    tab: 'projects',
    query: '',
    likedPostIds: new Set(),
    extraCommentsByPost: new Map(),
  });
  assert.ok(Array.isArray(projectPosts));

  const popularTags = useCases.extractPopularFeedTags(snap.posts, 8);
  assert.ok(popularTags.length >= 1);
  const tagFiltered = useCases.queryHomeFeed({
    allPosts: snap.posts,
    tab: 'all',
    query: '',
    likedPostIds: new Set(),
    extraCommentsByPost: new Map(),
    tag: popularTags[0].tag,
  });
  assert.ok(tagFiltered.length >= 1);

  const searchMatches = useCases.queryHomeFeed({
    allPosts: snap.posts,
    tab: 'latest',
    query: 'PostgreSQL',
    likedPostIds: new Set(),
    extraCommentsByPost: new Map(),
  });
  assert.ok(searchMatches.length >= 1);
});

test('Filtering rules isolate questions, projects, tools, updates, groups, learning, and members', () => {
  const { useCases } = createTestUseCases();
  const snap = useCases.getInitialSnapshot();

  const solvedQuestions = useCases.filterQuestions(snap.posts, 'solved', '');
  assert.ok(solvedQuestions.length >= 1);
  assert.ok(solvedQuestions.every((q) => q.kind === 'question' && q.questionStatus === 'solved'));

  const openSourceProjects = useCases.filterProjects(snap.projects, 'open-source', 'TypeScript', '');
  assert.ok(openSourceProjects.length >= 1);

  const openTools = useCases.filterTools(snap.tools, 'open-source', '');
  assert.ok(openTools.length >= 2);

  const researchUpdates = useCases.filterAiUpdates(snap.aiUpdates, 'research', '');
  assert.ok(researchUpdates.length >= 1);

  const regionalGroups = useCases.filterGroups(snap.groups, 'regional', '');
  assert.ok(regionalGroups.length >= 3);

  const arabicBeginnerTracks = useCases.filterLearningResources(
    snap.learningResources,
    'beginner',
    'ar',
    '',
  );
  assert.ok(arabicBeginnerTracks.length >= 1);

  const sanaaMembers = useCases.filterMembers(snap.members, 'Sanaa', 'all', '');
  assert.equal(sanaaMembers.length, 1);
  assert.equal(sanaaMembers[0].cityAr, 'صنعاء');
});

test('NotificationUseCases filters All, Mentions, Comments, and Unread cleanly', async () => {
  const notifications = new NotificationUseCases({
    repository: new DemoNotificationAdapter(),
  });
  const { items } = await notifications.listNotifications('demo-user-1');
  assert.equal(notifications.filterItems(items, 'all').length, items.length);

  const mentions = notifications.filterItems(items, 'mentions');
  assert.ok(mentions.length >= 1);
  assert.ok(mentions.every((item) => item.type === 'mention'));

  const comments = notifications.filterItems(items, 'comments');
  assert.ok(comments.length >= 1);
  assert.ok(comments.every((item) => item.type === 'comment' || item.type === 'reply'));

  const unread = notifications.filterItems(items, 'unread');
  assert.ok(unread.every((item) => item.readAt === null));
});

test('Lab and Learning filtering rules isolate project ideas and interactive tools', () => {
  const { useCases } = createTestUseCases();
  const ideas = useCases.getProjectIdeas();
  const tools = useCases.getInteractiveTools();

  assert.ok(ideas.length >= 3);
  assert.ok(tools.length >= 10);

  const webIdeas = useCases.filterProjectIdeas(ideas, 'web', 'all', '');
  assert.ok(webIdeas.every((idea) => idea.domain === 'web'));

  const securityTools = useCases.filterInteractiveTools(tools, 'security-crypto', '');
  assert.ok(securityTools.length >= 2);
  assert.ok(securityTools.every((t) => t.category === 'security-crypto'));
});

test('Lab Zod schemas validate developer notes, project creation, and AI mentor prompts', () => {
  const validNote = developerNoteSchema.safeParse({
    title: 'ملاحظات RLS',
    content: 'تفعيل Row Level Security على كل جدول خاص بالمستخدم.',
    tagsRaw: 'PostgreSQL, Security',
  });
  assert.equal(validNote.success, true);

  const shortNote = developerNoteSchema.safeParse({
    title: 'أ',
    content: 'قصير',
  });
  assert.equal(shortNote.success, false);

  const validProject = projectCreateSchema.safeParse({
    name: 'منصة التوثيق العربية',
    summaryAr: 'منصة مفتوحة المصدر لتوثيق واجهات البرمجة باللغة العربية.',
    stackRaw: 'TypeScript, React, Supabase',
    maturity: 'open-source',
    repoUrl: 'https://github.com/Bandar2025/Yemen-Devs',
  });
  assert.equal(validProject.success, true);

  const insecureRepo = projectCreateSchema.safeParse({
    name: 'مشروع تجريبي',
    summaryAr: 'ملخص طويل بما يكفي للتحقق من الرابط غير الآمن.',
    stackRaw: 'TypeScript',
    maturity: 'prototype',
    repoUrl: 'http://insecure.example.com',
  });
  assert.equal(insecureRepo.success, false);

  const validMentor = aiMentorQuerySchema.safeParse({
    prompt: 'كيف أصمم معمارية نظيفة تدعم العمل دون اتصال؟',
  });
  assert.equal(validMentor.success, true);
});

