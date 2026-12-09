import type {
  AccessBoundaryState,
  CommentItem,
  CommunityPost,
  CommunitySnapshot,
  CuratedSite,
  DailyChallenge,
  DeveloperNote,
  DeveloperProject,
  FeedSortTab,
  GlobalSearchResults,
  InteractiveToolMeta,
  LabToolDefinition,
  LabToolId,
  LanguageGuide,
  MemberProfile,
  ProjectIdea,
  RoadmapTrack,
  StoredComposerDraft,
} from '../08-domain';
import {
  buildMemberLookup,
  extractPopularFeedTags,
  filterAiUpdates,
  filterDiscussions,
  filterGroups,
  filterInteractiveTools,
  filterLabTools,
  filterLearningResources,
  filterMembers,
  filterProjectIdeas,
  filterProjects,
  filterQuestions,
  filterSavedProjects,
  filterTools,
  searchCommunityEntities,
  sortAndFilterFeedPosts,
} from '../09-business-rules';
import {
  developerNoteSchema,
  isSafeHttpsUrl,
  projectCreateSchema,
  validateCommentBody,
  validatePostDraft,
  type PostDraftInput,
  type ValidationResult,
} from '../10-validation';
import type {
  IAccessBoundaryContract,
  ICommunityRepository,
  IDraftStorageContract,
  ILabFavoritesContract,
} from '../11-repository-contracts';

export interface CommunityUseCasesDeps {
  readonly repository: ICommunityRepository;
  readonly draftStorage: IDraftStorageContract;
  readonly accessBoundary: IAccessBoundaryContract;
  readonly labFavoritesStorage?: ILabFavoritesContract;
}

export class CommunityUseCases {
  private readonly repository: ICommunityRepository;
  private readonly draftStorage: IDraftStorageContract;
  private readonly accessBoundary: IAccessBoundaryContract;
  private readonly labFavoritesStorage?: ILabFavoritesContract;

  constructor(deps: CommunityUseCasesDeps) {
    this.repository = deps.repository;
    this.draftStorage = deps.draftStorage;
    this.accessBoundary = deps.accessBoundary;
    this.labFavoritesStorage = deps.labFavoritesStorage;
  }

  getInitialSnapshot(): CommunitySnapshot {
    return this.repository.getSnapshot();
  }

  getAccessBoundary(): AccessBoundaryState {
    return this.accessBoundary.getAccessBoundary(
      this.repository.getSnapshot().previewProfileId,
    );
  }

  getMembersMap(): ReadonlyMap<string, MemberProfile> {
    return buildMemberLookup(this.repository.getMembers());
  }

  getProjectIdeas(): readonly ProjectIdea[] {
    return this.repository.getProjectIdeas?.() ?? [];
  }

  getInteractiveTools(): readonly InteractiveToolMeta[] {
    return this.repository.getInteractiveTools?.() ?? [];
  }

  getLabTools(): readonly LabToolDefinition[] {
    return this.repository.getLabTools?.() ?? [];
  }

  getLanguageGuides(): readonly LanguageGuide[] {
    return this.repository.getLanguageGuides?.() ?? [];
  }

  getRoadmapTracks(): readonly RoadmapTrack[] {
    return this.repository.getRoadmapTracks?.() ?? [];
  }

  getDailyChallenges(): readonly DailyChallenge[] {
    return this.repository.getDailyChallenges?.() ?? [];
  }

  getCuratedSites(): readonly CuratedSite[] {
    return this.repository.getCuratedSites?.() ?? [];
  }


  queryHomeFeed(params: {
    allPosts: readonly CommunityPost[];
    tab: FeedSortTab;
    query: string;
    likedPostIds: ReadonlySet<string>;
    extraCommentsByPost: ReadonlyMap<string, number>;
    bookmarkedIds?: ReadonlySet<string>;
    bookmarkedOnly?: boolean;
    tag?: string;
  }): readonly CommunityPost[] {
    return sortAndFilterFeedPosts({
      posts: params.allPosts,
      membersById: this.getMembersMap(),
      tab: params.tab,
      query: params.query,
      likedPostIds: params.likedPostIds,
      extraCommentsByPost: params.extraCommentsByPost,
      bookmarkedIds: params.bookmarkedIds,
      bookmarkedOnly: params.bookmarkedOnly,
      tag: params.tag,
    });
  }

  querySavedProjects(params: {
    projects: readonly DeveloperProject[];
    bookmarkedIds: ReadonlySet<string>;
    query: string;
  }): readonly DeveloperProject[] {
    return filterSavedProjects(params);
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
      feed: { ar: 'مشاركة مجتمعية', en: 'Community Post' },
      discussion: { ar: 'نقاش مفتوح', en: 'Discussion' },
      question: { ar: 'سؤال تقني', en: 'Tech Question' },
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
      createdAtLabelAr: 'الآن',
      createdAtLabelEn: 'Just now',
      readMinutes: Math.max(1, Math.ceil(body.split(/\s+/).length / 180)),
      likesCount: 0,
      commentsCount: 0,
      questionStatus: validated.value.kind === 'question' ? 'open' : undefined,
      environmentStack: validated.value.environmentStack,
      origin: 'local-session',
    };

    this.draftStorage.clearDraft();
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
      authorName: previewMember ? previewMember.nameAr : 'مطور في المجتمع',
      authorRole: previewMember ? previewMember.roleTitleAr : 'عضو المجتمع',
      body: validated.value,
      createdAtLabel: 'الآن',
      origin: 'local-session',
    };

    return { ok: true, errors: [], value: comment };
  }

  createLocalDemoProject(input: {
    readonly name: string;
    readonly summaryAr: string;
    readonly summaryEn?: string;
    readonly stackRaw: string;
    readonly maturity: DeveloperProject['maturity'];
    readonly contributorsNeededRaw?: string;
    readonly repoUrl?: string;
  }): ValidationResult<DeveloperProject> {
    const parsed = projectCreateSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        errors: parsed.error.issues.map((issue) => issue.message),
      };
    }

    const stack = parsed.data.stackRaw
      .split(/[,،]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const contributorsNeeded = (parsed.data.contributorsNeededRaw ?? '')
      .split(/[,،]+/)
      .map((c) => c.trim())
      .filter((c) => c.length > 0);

    const created: DeveloperProject = {
      id: `proj-${Date.now()}`,
      ownerId: this.repository.getSnapshot().previewProfileId,
      name: parsed.data.name,
      summaryAr: parsed.data.summaryAr,
      summaryEn: parsed.data.summaryEn || parsed.data.summaryAr,
      stack: stack.length > 0 ? stack : ['TypeScript'],
      maturity: parsed.data.maturity,
      contributorsNeeded,
      starsCount: 1,
      repoUrl: parsed.data.repoUrl || 'https://github.com/Bandar2025/Yemen-Devs',
      origin: 'local-session',
    };

    return { ok: true, errors: [], value: created };
  }

  createLocalDeveloperNote(input: {
    readonly title: string;
    readonly content: string;
    readonly tagsRaw?: string;
  }): ValidationResult<DeveloperNote> {
    const parsed = developerNoteSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        errors: parsed.error.issues.map((issue) => issue.message),
      };
    }

    const tags = (parsed.data.tagsRaw ?? '')
      .split(/[,،\s]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const note: DeveloperNote = {
      id: `note-${Date.now()}`,
      title: parsed.data.title,
      content: parsed.data.content,
      tags: tags.length > 0 ? tags : ['ملاحظة'],
      updatedAtIso: new Date().toISOString(),
      origin: 'local-session',
    };

    return { ok: true, errors: [], value: note };
  }

  loadSavedDraft(): StoredComposerDraft | null {
    return this.draftStorage.loadDraft();
  }

  persistDraft(draft: Omit<StoredComposerDraft, 'updatedAt'>): void {
    this.draftStorage.saveDraft(draft);
  }

  clearSavedDraft(): void {
    this.draftStorage.clearDraft();
  }

  loadFavoriteLabTools(): readonly LabToolId[] {
    return this.labFavoritesStorage?.loadFavoriteToolIds() ?? [];
  }

  saveFavoriteLabTools(ids: readonly LabToolId[]): void {
    this.labFavoritesStorage?.saveFavoriteToolIds(ids);
  }

  searchCommunity(params: {
    readonly query: string;
    readonly posts: readonly CommunityPost[];
    readonly members: readonly MemberProfile[];
    readonly projects: readonly DeveloperProject[];
    readonly limitPerGroup?: number;
  }): GlobalSearchResults {
    return searchCommunityEntities({
      query: params.query,
      posts: params.posts,
      members: params.members,
      membersById: this.getMembersMap(),
      projects: params.projects,
      limitPerGroup: params.limitPerGroup,
    });
  }

  readonly filterQuestions = filterQuestions;
  readonly filterDiscussions = filterDiscussions;
  readonly filterProjects = filterProjects;
  readonly filterTools = filterTools;
  readonly filterAiUpdates = filterAiUpdates;
  readonly filterGroups = filterGroups;
  readonly filterLearningResources = filterLearningResources;
  readonly filterMembers = filterMembers;
  readonly filterProjectIdeas = filterProjectIdeas;
  readonly filterInteractiveTools = filterInteractiveTools;
  readonly filterLabTools = filterLabTools;
  readonly extractPopularFeedTags = extractPopularFeedTags;
  readonly isSafeHttpsUrl = isSafeHttpsUrl;
}
