import { getPhaseOneAccessBoundary, type AccessBoundaryState } from '../06-auth-boundary';
import type {
  CommentItem,
  CommunityPost,
  CommunitySnapshot,
  FeedSortTab,
  MemberProfile,
} from '../08-domain';
import {
  buildMemberLookup,
  filterAiUpdates,
  filterDiscussions,
  filterGroups,
  filterLearningResources,
  filterMembers,
  filterProjects,
  filterQuestions,
  filterTools,
  sortAndFilterFeedPosts,
} from '../09-business-rules';
import {
  validateCommentBody,
  validatePostDraft,
  type PostDraftInput,
  type ValidationResult,
} from '../10-validation';
import type { ICommunityRepository } from '../11-repository-contracts';
import {
  clearComposerDraft,
  loadComposerDraft,
  saveComposerDraft,
  type StoredComposerDraft,
} from '../13-persistence';

export class CommunityUseCases {
  private readonly repository: ICommunityRepository;

  constructor(repository: ICommunityRepository) {
    this.repository = repository;
  }

  getInitialSnapshot(): CommunitySnapshot {
    return this.repository.getSnapshot();
  }

  getAccessBoundary(): AccessBoundaryState {
    return getPhaseOneAccessBoundary(this.repository.getSnapshot().previewProfileId);
  }

  getMembersMap(): ReadonlyMap<string, MemberProfile> {
    return buildMemberLookup(this.repository.getMembers());
  }

  queryHomeFeed(params: {
    allPosts: readonly CommunityPost[];
    tab: FeedSortTab;
    query: string;
    likedPostIds: ReadonlySet<string>;
    extraCommentsByPost: ReadonlyMap<string, number>;
  }): readonly CommunityPost[] {
    return sortAndFilterFeedPosts({
      posts: params.allPosts,
      membersById: this.getMembersMap(),
      tab: params.tab,
      query: params.query,
      likedPostIds: params.likedPostIds,
      extraCommentsByPost: params.extraCommentsByPost,
    });
  }

  createLocalDemoPost(input: PostDraftInput): ValidationResult<CommunityPost> {
    const validated = validatePostDraft(input);
    if (!validated.ok || !validated.value) {
      return { ok: false, errors: validated.errors };
    }

    const previewId = this.repository.getSnapshot().previewProfileId;
    const nowIso = new Date().toISOString();
    const body = validated.value.body;
    const excerpt = body.length > 150 ? `${body.slice(0, 147)}...` : body;

    const categoryMap = {
      feed: { ar: 'مشاركة مجتمعية (محلي)', en: 'Community Post (Local)' },
      discussion: { ar: 'نقاش مفتوح (محلي)', en: 'Discussion (Local)' },
      question: { ar: 'سؤال تقني (محلي)', en: 'Tech Question (Local)' },
    } as const;

    const createdPost: CommunityPost = {
      id: `local-post-${Date.now()}`,
      kind: validated.value.kind,
      authorId: previewId,
      title: validated.value.title,
      excerpt,
      body,
      categoryAr: categoryMap[validated.value.kind].ar,
      categoryEn: categoryMap[validated.value.kind].en,
      tags: validated.value.tags,
      createdAtIso: nowIso,
      createdAtLabelAr: 'الآن (معاينة محلية)',
      createdAtLabelEn: 'Just now (local preview)',
      readMinutes: Math.max(1, Math.ceil(body.split(/\s+/).length / 180)),
      likesCount: 0,
      commentsCount: 0,
      questionStatus: validated.value.kind === 'question' ? 'open' : undefined,
      environmentStack: validated.value.environmentStack,
      origin: 'local-session',
    };

    clearComposerDraft();
    return { ok: true, errors: [], value: createdPost };
  }

  createLocalDemoComment(postId: string, rawBody: string): ValidationResult<CommentItem> {
    const validated = validateCommentBody(rawBody);
    if (!validated.ok || !validated.value) {
      return { ok: false, errors: validated.errors };
    }

    const snapshot = this.repository.getSnapshot();
    const previewMember = snapshot.members.find((m) => m.id === snapshot.previewProfileId);

    const comment: CommentItem = {
      id: `local-comment-${Date.now()}`,
      postId,
      authorId: snapshot.previewProfileId,
      authorName: previewMember ? previewMember.nameAr : 'عضو المعاينة التجريبية',
      authorRole: previewMember ? previewMember.roleTitleAr : 'معاينة محلية',
      body: validated.value,
      createdAtLabel: 'الآن (محلي في هذه الجلسة)',
      origin: 'local-session',
    };

    return { ok: true, errors: [], value: comment };
  }

  loadSavedDraft(): StoredComposerDraft | null {
    return loadComposerDraft();
  }

  persistDraft(draft: Omit<StoredComposerDraft, 'updatedAt'>): void {
    saveComposerDraft(draft);
  }

  clearSavedDraft(): void {
    clearComposerDraft();
  }

  readonly filterQuestions = filterQuestions;
  readonly filterDiscussions = filterDiscussions;
  readonly filterProjects = filterProjects;
  readonly filterTools = filterTools;
  readonly filterAiUpdates = filterAiUpdates;
  readonly filterGroups = filterGroups;
  readonly filterLearningResources = filterLearningResources;
  readonly filterMembers = filterMembers;
}
