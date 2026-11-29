import assert from 'node:assert/strict';
import test from 'node:test';
import { CommunityUseCases } from '../src/layers/07-application';
import { isSafeHttpsUrl, validateCommentBody, validatePostDraft } from '../src/layers/10-validation';
import { DemoCommunityAdapter } from '../src/layers/12-data-adapters';

test('Access boundary honestly identifies Phase 1 Demo Preview without fake auth', () => {
  const useCases = new CommunityUseCases(new DemoCommunityAdapter());
  const boundary = useCases.getAccessBoundary();

  assert.equal(boundary.mode, 'phase-1-demo-preview');
  assert.equal(boundary.isAuthenticated, false);
  assert.equal(boundary.canPersistToServer, false);
});

test('Snapshot clearly marks demo-seed origin', () => {
  const useCases = new CommunityUseCases(new DemoCommunityAdapter());
  const snapshot = useCases.getInitialSnapshot();

  assert.equal(snapshot.sourceMode, 'phase-1-demo-seed');
  assert.ok(snapshot.posts.length >= 5);
  assert.ok(snapshot.members.length >= 4);
  assert.ok(snapshot.projects.length >= 3);
  assert.ok(snapshot.tools.length >= 4);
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

test('Creating a local demo post marks origin as local-session', () => {
  const useCases = new CommunityUseCases(new DemoCommunityAdapter());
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
  assert.equal(created.value.questionStatus, 'open');
  assert.deepEqual(created.value.tags, ['TypeScript', 'Architecture']);
});

test('Filtering rules isolate questions, projects, tools, and members accurately', () => {
  const useCases = new CommunityUseCases(new DemoCommunityAdapter());
  const snap = useCases.getInitialSnapshot();

  const solvedQuestions = useCases.filterQuestions(snap.posts, 'solved', '');
  assert.ok(solvedQuestions.length >= 1);
  assert.ok(solvedQuestions.every((q) => q.kind === 'question' && q.questionStatus === 'solved'));

  const openSourceProjects = useCases.filterProjects(snap.projects, 'open-source', 'TypeScript', '');
  assert.ok(openSourceProjects.length >= 1);

  const sanaaMembers = useCases.filterMembers(snap.members, 'Sanaa', 'all', '');
  assert.equal(sanaaMembers.length, 1);
  assert.equal(sanaaMembers[0].cityAr, 'صنعاء');
});
