import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpLeft,
  Bookmark,
  BookOpen,
  Bot,
  Cpu,
  Flame,
  FolderGit2,
  Hash,
  Heart,
  HelpCircle,
  Layers,
  MessageSquare,
  PenSquare,
  Rocket,
  Send,
  Star,
  UserPlus,
  UsersRound,
  Wrench,
  X,
} from 'lucide-react';
import {
  AuthorAvatar,
  BrandMark,
  Button,
  EmptyState,
  ErrorAlert,
  Input,
  SegmentedTabs,
  SkeletonBlock,
  Textarea,
  usePointerTilt3D,
} from '../../03-design-system';
import { useAuth, useCommunityState } from '../../04-ui-state';
import { stripCodeFromMarkdown, type FeedSortTab, type PostKind, type RouteId } from '../../08-domain';
import { PostCard } from '../components/PostCard';
import { ResilientMediaFrame } from '../components/ResilientMediaFrame';

interface HomeFeedPageProps {
  readonly onNavigate: (id: RouteId) => void;
  readonly onNavigatePath?: (path: string) => void;
  readonly autoOpenComposerKey?: number;
}

const HERO_WORKSPACE_IMAGE = '/src/assets/images/hero_coding_workspace_1796602925433.jpg';
const PROJECTS_SHOWCASE_IMAGE = '/src/assets/images/featured_project_showcase_1796602926050.jpg';

export const HomeFeedPage: React.FC<HomeFeedPageProps> = ({
  onNavigate,
  onNavigatePath,
  autoOpenComposerKey = 0,
}) => {
  const {
    isRtl,
    useCases,
    posts,
    projects,
    labTools,
    members,
    membersById,
    globalSearch,
    setGlobalSearch,
    likedPostIds,
    bookmarkedIds,
    toggleBookmark,
    inspectMemberProfile,
    setActiveThreadPostId,
    extraCommentsCountByPost,
    publishForumPost,
    forumLoading,
    forumLoadingMore,
    hasMorePosts,
    loadMorePosts,
  } = useCommunityState();
  const { session } = useAuth();

  const [tab, setTab] = useState<FeedSortTab>('all');
  const [selectedTag, setSelectedTag] = useState('');
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);
  const [isTabLoading, setIsTabLoading] = useState(false);
  const [visibleCount, setVisibleCount] = useState(10);
  const [composerExpanded, setComposerExpanded] = useState(false);
  const [postKind, setPostKind] = useState<PostKind>('feed');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [draftSavedNotice, setDraftSavedNotice] = useState(false);
  const [formErrors, setFormErrors] = useState<readonly string[]>([]);
  const [requiresAuthPrompt, setRequiresAuthPrompt] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const composerSectionRef = useRef<HTMLDivElement | null>(null);
  const heroTiltHandlers = usePointerTilt3D<HTMLElement>(true, 3);
  const cardTiltHandlers = usePointerTilt3D<HTMLElement>(true, 4);

  const previewMember = membersById.get('demo-user-1');
  const memberName = session.isAuthenticated && session.user
    ? session.user.displayName
    : previewMember
      ? isRtl
        ? previewMember.nameAr
        : previewMember.nameEn
      : isRtl
        ? 'طارق الحربي'
        : 'Tariq Al-Harbi';

  useEffect(() => {
    const saved = useCases.loadSavedDraft();
    if (saved) {
      setPostKind(saved.kind);
      setTitle(saved.title);
      setBody(saved.body);
      setTagsRaw(saved.tagsRaw);
      if (saved.title || saved.body) {
        setComposerExpanded(true);
        setDraftSavedNotice(true);
      }
    }
  }, [useCases]);

  useEffect(() => {
    if (!title && !body && !tagsRaw) return;
    const timer = window.setTimeout(() => {
      useCases.persistDraft({ kind: postKind, title, body, tagsRaw });
      setDraftSavedNotice(true);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [postKind, title, body, tagsRaw, useCases]);

  const handleTabChange = (nextTab: FeedSortTab) => {
    if (nextTab === tab) return;
    setTab(nextTab);
    setVisibleCount(10);
    setIsTabLoading(true);
    window.setTimeout(() => setIsTabLoading(false), 140);
  };

  useEffect(() => {
    setVisibleCount(10);
  }, [globalSearch, selectedTag]);

  useEffect(() => {
    if (autoOpenComposerKey <= 0) return;
    setComposerExpanded(true);
    const timer = window.setTimeout(() => {
      composerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const titleInput = document.getElementById('home-post-title');
      if (titleInput instanceof HTMLInputElement) {
        titleInput.focus();
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [autoOpenComposerKey]);

  const handleToggleBookmarkedOnly = () => {
    setShowBookmarkedOnly((prev) => !prev);
    setVisibleCount(10);
  };

  const feedPosts = useMemo(
    () =>
      useCases.queryHomeFeed({
        allPosts: posts,
        tab,
        query: globalSearch,
        likedPostIds,
        extraCommentsByPost: extraCommentsCountByPost,
        bookmarkedIds,
        bookmarkedOnly: showBookmarkedOnly,
        tag: selectedTag || undefined,
      }),
    [
      useCases,
      posts,
      tab,
      globalSearch,
      likedPostIds,
      extraCommentsCountByPost,
      bookmarkedIds,
      showBookmarkedOnly,
      selectedTag,
    ],
  );

  const popularTags = useMemo(
    () => useCases.extractPopularFeedTags(posts, 12),
    [useCases, posts],
  );

  const newestMembers = useMemo(() => members.slice(0, 5), [members]);

  const topPosts = useMemo(() => {
    return [...posts]
      .sort((a, b) => {
        const aScore =
          a.likesCount +
          (likedPostIds.has(a.id) ? 1 : 0) +
          a.commentsCount +
          (extraCommentsCountByPost.get(a.id) ?? 0);
        const bScore =
          b.likesCount +
          (likedPostIds.has(b.id) ? 1 : 0) +
          b.commentsCount +
          (extraCommentsCountByPost.get(b.id) ?? 0);
        return bScore - aScore;
      })
      .slice(0, 3);
  }, [posts, likedPostIds, extraCommentsCountByPost]);

  const savedProjects = useMemo(
    () =>
      showBookmarkedOnly
        ? useCases.querySavedProjects({
            projects,
            bookmarkedIds,
            query: globalSearch,
          })
        : [],
    [showBookmarkedOnly, useCases, projects, bookmarkedIds, globalSearch],
  );

  const totalSavedCount = useMemo(() => {
    const savedPostsCount = posts.filter((p) => bookmarkedIds.has(p.id)).length;
    const savedProjectsCount = projects.filter((p) => bookmarkedIds.has(p.id)).length;
    return savedPostsCount + savedProjectsCount;
  }, [posts, projects, bookmarkedIds]);

  const totalDisplayedCount = feedPosts.length + savedProjects.length;

  const visibleFeedPosts = useMemo(
    () => feedPosts.slice(0, visibleCount),
    [feedPosts, visibleCount],
  );

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPublishing) return;
    setIsPublishing(true);
    try {
      const res = await publishForumPost({
        kind: postKind,
        title,
        body,
        tagsRaw,
      });
      if (!res.ok) {
        setFormErrors(res.errors);
        setRequiresAuthPrompt(Boolean(res.requiresAuth));
        return;
      }
      setFormErrors([]);
      setRequiresAuthPrompt(false);
      setTitle('');
      setBody('');
      setTagsRaw('');
      setDraftSavedNotice(false);
      setComposerExpanded(false);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleClearDraft = () => {
    setTitle('');
    setBody('');
    setTagsRaw('');
    setFormErrors([]);
    setRequiresAuthPrompt(false);
    setDraftSavedNotice(false);
    useCases.clearSavedDraft();
    setComposerExpanded(false);
  };

  const handleLoadMore = async () => {
    setVisibleCount((prev) => prev + 10);
    if (hasMorePosts) {
      await loadMorePosts();
    }
  };

  const shortcuts: ReadonlyArray<{
    readonly id: RouteId;
    readonly label: string;
    readonly icon: React.ComponentType<{ readonly className?: string }>;
  }> = [
    { id: 'projects', label: isRtl ? 'المشاريع' : 'Projects', icon: FolderGit2 },
    { id: 'lab', label: isRtl ? 'مختبر المطور' : 'Developer Lab', icon: Wrench },
    { id: 'learning', label: isRtl ? 'خرائط التعلم' : 'Learning Hub', icon: BookOpen },
    { id: 'qa', label: isRtl ? 'الأسئلة والنقاشات' : 'Q&A & RFCs', icon: HelpCircle },
    { id: 'stacks', label: isRtl ? 'بيئات العمل' : 'Stacks', icon: Layers },
    { id: 'ai-mentor', label: isRtl ? 'المرشد الذكي' : 'AI Mentor', icon: Bot },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Showcase Hero Card: Prominent Yemen Devs Brand + Actions + 3D Cinematic Workspace */}
      <section
        {...heroTiltHandlers}
        aria-label={
          session.isAuthenticated
            ? isRtl
              ? 'ترحيب العضو'
              : 'Member Welcome'
            : isRtl
              ? 'مقدمة منصة Yemen Devs'
              : 'Yemen Devs Overview'
        }
        className="ydc-showcase-hero ydc-3d-card rounded-2xl p-4 sm:p-6 lg:p-7 group"
      >
        <div aria-hidden="true" className="ydc-hero-grid-veil pointer-events-none absolute inset-0" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between gap-4 sm:gap-5 min-w-0 text-start">
            <div className="space-y-2.5 min-w-0">
              <div className="flex items-center gap-3 min-w-0">
                <BrandMark size="md" className="shrink-0" />
                <div className="min-w-0">
                  <h1
                    dir="ltr"
                    className="ydc-font-display text-2xl sm:text-3xl lg:text-[2.125rem] font-extrabold tracking-tight leading-none text-[var(--ydc-text)]"
                  >
                    Yemen{' '}
                    <span className="bg-gradient-to-r from-[#14b8a6] via-[#2dd4bf] to-[#f59e0b] bg-clip-text text-transparent">
                      Devs
                    </span>
                  </h1>
                  <p className="mt-1 text-xs sm:text-[13px] font-semibold text-[var(--ydc-accent-text)]">
                    {isRtl ? 'منصة المطورين اليمنيين والعرب' : 'Yemeni & Arab Developers Hub'}
                  </p>
                </div>
              </div>

              <p className="text-sm sm:text-base lg:text-[1.0625rem] font-semibold leading-relaxed text-[var(--ydc-text-secondary)] max-w-2xl">
                {session.isAuthenticated
                  ? isRtl
                    ? `أهلاً بك يا ${memberName} — واصل نشر مشاريعك ونقاشاتك التقنية.`
                    : `Welcome back, ${memberName} — continue sharing builds and engineering discussions.`
                  : isRtl
                    ? 'مساحة تجمع المبرمجين اليمنيين والعرب، وتحوّل المعرفة إلى مشاريع حقيقية.'
                    : 'Where Yemeni & Arab developers turn knowledge into production projects.'}
              </p>
            </div>

            {!session.isAuthenticated ? (
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                {onNavigatePath ? (
                  <Button
                    variant="primary"
                    size="sm"
                    className="ydc-cta-gradient sm:min-h-[40px] sm:px-4 sm:text-sm"
                    onClick={() => onNavigatePath('/register')}
                  >
                    <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                    <span>{isRtl ? 'انضم للمجتمع' : 'Join Community'}</span>
                  </Button>
                ) : null}
                <Button
                  variant="secondary"
                  size="sm"
                  className="sm:min-h-[40px] sm:px-4 sm:text-sm"
                  onClick={() => onNavigate('projects')}
                >
                  <Rocket className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                  <span>{isRtl ? 'استكشف المشاريع' : 'Explore Projects'}</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="sm:min-h-[40px] sm:px-4 sm:text-sm"
                  onClick={() => setComposerExpanded(true)}
                >
                  <PenSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                  <span>{isRtl ? 'منشور جديد' : 'New Post'}</span>
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                <Button
                  variant="primary"
                  size="sm"
                  className="ydc-cta-gradient sm:min-h-[40px] sm:px-4 sm:text-sm"
                  onClick={() => setComposerExpanded(true)}
                >
                  <PenSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                  <span>{isRtl ? 'منشور جديد' : 'New Post'}</span>
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="sm:min-h-[40px] sm:px-4 sm:text-sm"
                  onClick={() => onNavigate('projects')}
                >
                  <Rocket className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                  <span>{isRtl ? 'المشاريع' : 'Projects'}</span>
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="sm:min-h-[40px] sm:px-4 sm:text-sm"
                  onClick={() => onNavigate('lab')}
                >
                  <Wrench className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                  <span>{isRtl ? 'المختبر' : 'Lab'}</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="sm:min-h-[40px] sm:px-4 sm:text-sm"
                  onClick={() => onNavigate('profile')}
                >
                  <span>{isRtl ? 'مساحتي' : 'Space'}</span>
                </Button>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 min-w-0">
            <ResilientMediaFrame
              src={HERO_WORKSPACE_IMAGE}
              alt={
                isRtl
                  ? 'مساحة عمل برمجية حديثة بإضاءة سينمائية هادئة'
                  : 'Modern software engineering studio workspace in calm cinematic lighting'
              }
              aspectClass="aspect-[16/9] lg:aspect-auto lg:h-full lg:min-h-[200px]"
              priority
            />
          </div>
        </div>
      </section>

      {/* Expand-on-Hover Glassmorphism Shortcut Dock */}
      <nav
        aria-label={isRtl ? 'اختصارات المنصة السريعة' : 'Quick platform shortcuts'}
        className="ydc-shortcut-dock rounded-2xl p-1.5 sm:p-2 flex items-center justify-start md:flex-wrap md:justify-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar"
      >
        {shortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              title={item.label}
              aria-label={item.label}
              className="ydc-shortcut-item px-2.5 sm:px-3.5 text-[11px] sm:text-sm font-semibold text-[var(--ydc-text-secondary)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
            >
              <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--ydc-accent-text)] shrink-0" aria-hidden="true" />
              <span className="ydc-shortcut-label">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Asymmetric Feed + Light 2-Card Discovery Rail */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-5 min-w-0">
          {/* Expandable Composer */}
          <div ref={composerSectionRef}>
            <section
              {...cardTiltHandlers}
              aria-label={isRtl ? 'إنشاء منشور جديد' : 'Create Forum Post'}
              className="ydc-code-card ydc-3d-card rounded-2xl p-4 sm:p-5"
            >
              {!composerExpanded ? (
                <div className="flex items-center gap-3">
                  <AuthorAvatar
                    name={memberName}
                    avatarUrl={
                      session.isAuthenticated && session.user
                        ? session.user.avatarUrl
                        : previewMember?.avatarUrl
                    }
                    size="sm"
                  />
                  <button
                    type="button"
                    onClick={() => setComposerExpanded(true)}
                    className="flex-1 min-h-[42px] px-4 rounded-xl bg-[var(--ydc-bg)] border border-[var(--ydc-border)] hover:border-[var(--ydc-border-strong)] text-start text-sm text-[var(--ydc-text-muted)] transition-colors cursor-pointer truncate"
                  >
                    {isRtl
                      ? 'شارك فكرة هندسية، تجربة مشروع، أو سؤالًا برمجيًا...'
                      : 'Share an architecture note, build log, or question...'}
                  </button>
                </div>
              ) : (
                <form onSubmit={handlePublishPost} className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[var(--ydc-text)]">
                        {isRtl ? 'إنشاء مشاركة في الملتقى' : 'Create Community Post'}
                      </h3>
                      {draftSavedNotice ? (
                        <span className="text-xs font-medium text-[var(--ydc-accent-text)]">
                          {isRtl ? '· مسودة محفوظة محليًا' : '· Draft saved locally'}
                        </span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => setComposerExpanded(false)}
                      aria-label={isRtl ? 'طي المحرر' : 'Collapse composer'}
                      className="min-w-[36px] min-h-[36px] rounded-lg inline-flex items-center justify-center text-[var(--ydc-text-muted)] hover:bg-[var(--ydc-surface-muted)] cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <SegmentedTabs<PostKind>
                    ariaLabel={isRtl ? 'نوع المشاركة' : 'Post kind'}
                    value={postKind}
                    onChange={setPostKind}
                    options={[
                      { id: 'feed', label: isRtl ? 'منشور تقني' : 'Tech Note' },
                      { id: 'discussion', label: isRtl ? 'نقاش معماري' : 'Discussion' },
                      { id: 'question', label: isRtl ? 'سؤال برمجي' : 'Q&A' },
                    ]}
                  />

                  <Input
                    id="home-post-title"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (formErrors.length > 0) setFormErrors([]);
                    }}
                    placeholder={
                      isRtl ? 'عنوان واضح ومحدد للمشاركة...' : 'Clear, specific title...'
                    }
                    aria-label={isRtl ? 'عنوان المنشور' : 'Post title'}
                  />

                  <Textarea
                    id="home-post-body"
                    rows={4}
                    value={body}
                    onChange={(e) => {
                      setBody(e.target.value);
                      if (formErrors.length > 0) setFormErrors([]);
                    }}
                    placeholder={
                      isRtl
                        ? 'اشرح السياق الهندسي أو التجربة العملية باختصار...'
                        : 'Share architectural context or practical findings...'
                    }
                    aria-label={isRtl ? 'تفاصيل المنشور' : 'Post body'}
                  />

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex-1">
                      <Input
                        id="home-post-tags"
                        value={tagsRaw}
                        onChange={(e) => setTagsRaw(e.target.value)}
                        placeholder={
                          isRtl
                            ? 'وسوم: TypeScript, RTL, PostgreSQL'
                            : 'Tags: TypeScript, RTL, PostgreSQL'
                        }
                        aria-label={isRtl ? 'الوسوم' : 'Tags'}
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2 shrink-0">
                      {title || body || tagsRaw ? (
                        <Button type="button" variant="ghost" size="sm" onClick={handleClearDraft}>
                          {isRtl ? 'مسح المسودة' : 'Discard'}
                        </Button>
                      ) : null}
                      <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        className="ydc-cta-gradient"
                        disabled={isPublishing}
                      >
                        <Send className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {isPublishing
                            ? isRtl
                              ? 'جارٍ النشر...'
                              : 'Publishing...'
                            : isRtl
                              ? 'نشر المشاركة'
                              : 'Publish Post'}
                        </span>
                      </Button>
                    </div>
                  </div>

                  <ErrorAlert
                    title={
                      requiresAuthPrompt
                        ? isRtl
                          ? 'مطلوب تسجيل الدخول للنشر'
                          : 'Sign in required'
                        : isRtl
                          ? 'تعذر نشر المشاركة'
                          : 'Validation Error'
                    }
                    errors={formErrors}
                    onDismiss={() => {
                      setFormErrors([]);
                      setRequiresAuthPrompt(false);
                    }}
                  />

                  {requiresAuthPrompt && onNavigatePath ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ydc-border-strong)] bg-[var(--ydc-accent-soft)] px-4 py-2.5">
                      <span className="text-xs font-medium text-[var(--ydc-text)]">
                        {isRtl
                          ? 'مسودتك محفوظة محليًا ولن تضيع عند الانتقال لتسجيل الدخول.'
                          : 'Your draft is safely saved while you sign in.'}
                      </span>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        className="ydc-cta-gradient"
                        onClick={() => onNavigatePath('/login')}
                      >
                        {isRtl ? 'تسجيل الدخول الآن' : 'Sign In Now'}
                      </Button>
                    </div>
                  ) : null}
                </form>
              )}
            </section>
          </div>

          {/* Feed Tabs & Quick Bookmark Toggle */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <SegmentedTabs<FeedSortTab>
                  ariaLabel={isRtl ? 'ترتيب موجز المنشورات' : 'Feed sorting tabs'}
                  value={tab}
                  onChange={handleTabChange}
                  options={[
                    { id: 'all', label: isRtl ? 'الكل' : 'All' },
                    { id: 'latest', label: isRtl ? 'الأحدث' : 'Latest' },
                    { id: 'active', label: isRtl ? 'الأكثر تفاعلاً' : 'Most Active' },
                    { id: 'questions', label: isRtl ? 'أسئلة' : 'Questions' },
                    { id: 'projects', label: isRtl ? 'مشاريع' : 'Projects' },
                  ]}
                />

                <button
                  type="button"
                  onClick={handleToggleBookmarkedOnly}
                  aria-pressed={showBookmarkedOnly}
                  className={`min-h-[42px] sm:min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-xl border inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer ${
                    showBookmarkedOnly
                      ? 'bg-[var(--ydc-accent-soft)] border-[var(--ydc-border-strong)] text-[var(--ydc-accent-text)] shadow-[var(--ydc-glow-accent)]'
                      : 'bg-[var(--ydc-surface)] border-[var(--ydc-border)] text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)] hover:-translate-y-0.5'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 shrink-0 ${showBookmarkedOnly ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isRtl ? 'المحفوظة فقط' : 'Saved Only'}</span>
                  <span className="tabular-nums-data opacity-80">{totalSavedCount}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ydc-text-muted)] tabular-nums-data">
                {selectedTag ? (
                  <button
                    type="button"
                    onClick={() => setSelectedTag('')}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--ydc-accent-soft)] px-2.5 py-1 text-[var(--ydc-accent-text)] font-semibold hover:opacity-85 cursor-pointer"
                  >
                    <Hash className="w-3 h-3" aria-hidden="true" />
                    <span>{selectedTag}</span>
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                ) : null}
                {globalSearch ? (
                  <button
                    type="button"
                    onClick={() => setGlobalSearch('')}
                    className="text-[var(--ydc-accent-text)] font-medium hover:underline cursor-pointer"
                  >
                    {isRtl ? `مسح "${globalSearch}"` : `Clear "${globalSearch}"`}
                  </button>
                ) : null}
                <span>{isRtl ? `${totalDisplayedCount} عناصر` : `${totalDisplayedCount} items`}</span>
              </div>
            </div>
          </div>

          {/* Loading / Empty / Populated Feed States */}
          {isTabLoading || (forumLoading && totalDisplayedCount === 0) ? (
            <div className="space-y-4">
              <SkeletonBlock lines={3} />
              <SkeletonBlock lines={3} />
            </div>
          ) : totalDisplayedCount === 0 ? (
            <EmptyState
              title={
                showBookmarkedOnly
                  ? isRtl
                    ? 'لا توجد عناصر محفوظة مطابقة'
                    : 'No matching saved items'
                  : isRtl
                    ? 'لا توجد منشورات مطابقة'
                    : 'No matching posts'
              }
              description={
                showBookmarkedOnly
                  ? isRtl
                    ? 'احفظ أي نقاش أو مشروع باستخدام أيقونة الحفظ ليظهر هنا مباشرة.'
                    : 'Bookmark any discussion or project to reach it quickly from here.'
                  : isRtl
                    ? 'جرّب تعديل كلمات البحث أو التبديل بين تبويبات العرض.'
                    : 'Try adjusting your search query or switching feed tabs.'
              }
              actionLabel={isRtl ? 'إعادة ضبط البحث والفلاتر' : 'Reset search & filters'}
              onAction={() => {
                setGlobalSearch('');
                setSelectedTag('');
                setTab('all');
                setShowBookmarkedOnly(false);
              }}
            />
          ) : (
            <div className="space-y-4">
              {showBookmarkedOnly && savedProjects.length > 0 ? (
                <div className="space-y-3" aria-label={isRtl ? 'المشاريع المحفوظة' : 'Saved Projects'}>
                  {savedProjects.map((proj) => {
                    const owner = membersById.get(proj.ownerId);
                    const ownerName = owner ? (isRtl ? owner.nameAr : owner.nameEn) : 'Yemen Devs';
                    const maturityText =
                      proj.maturity === 'open-source'
                        ? isRtl
                          ? 'مفتوح المصدر'
                          : 'Open Source'
                        : proj.maturity === 'prototype'
                          ? isRtl
                            ? 'نموذج أولي'
                            : 'Prototype'
                          : isRtl
                            ? 'تطوير نشط'
                            : 'Active Dev';

                    return (
                      <article
                        {...cardTiltHandlers}
                        key={proj.id}
                        className="ydc-code-card ydc-3d-card rounded-2xl p-4 sm:p-5 lg:p-6 space-y-3 group"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ydc-text-muted)]">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[var(--ydc-accent-text)]">
                              {isRtl ? 'مشروع محفوظ' : 'Saved Project'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{maturityText}</span>
                          </div>
                          <span className="inline-flex items-center gap-1 tabular-nums-data">
                            <Star className="w-3.5 h-3.5" aria-hidden="true" />
                            {proj.starsCount}
                          </span>
                        </div>

                        <div className="space-y-1.5 text-start">
                          <h3 className="text-[1.0625rem] sm:text-lg font-extrabold tracking-tight text-[var(--ydc-text)] group-hover:text-[var(--ydc-accent-text)] transition-colors duration-200 leading-snug">
                            <button
                              type="button"
                              onClick={() => onNavigate('projects')}
                              className="text-start cursor-pointer"
                            >
                              {stripCodeFromMarkdown(proj.name)}
                            </button>
                          </h3>
                          <p className="ydc-body-text text-[var(--ydc-text-secondary)]">
                            {stripCodeFromMarkdown(isRtl ? proj.summaryAr : proj.summaryEn)}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-[var(--ydc-border)] flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => owner && inspectMemberProfile(owner.id, onNavigate)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ydc-text)] hover:underline cursor-pointer"
                          >
                            <AuthorAvatar name={ownerName} size="sm" />
                            <span>{ownerName}</span>
                          </button>

                          <div className="flex items-center gap-1.5 sm:gap-2">
                            <button
                              type="button"
                              onClick={() => toggleBookmark(proj.id)}
                              aria-pressed
                              className="min-h-[42px] sm:min-h-[38px] px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 bg-[var(--ydc-surface-muted)] text-[var(--ydc-text)] hover:opacity-90 transition-colors cursor-pointer"
                            >
                              <Bookmark
                                className="w-3.5 h-3.5 fill-current text-[var(--ydc-accent-text)]"
                                aria-hidden="true"
                              />
                              <span>{isRtl ? 'محفوظ' : 'Saved'}</span>
                            </button>

                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => onNavigate('projects')}
                            >
                              <span>{isRtl ? 'معرض المشاريع' : 'View Projects'}</span>
                              <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
                            </Button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : null}

              {visibleFeedPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  onNavigate={onNavigate}
                  onNavigatePath={onNavigatePath}
                />
              ))}

              {feedPosts.length > visibleCount || hasMorePosts ? (
                <div className="pt-2 flex justify-center">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="sm:min-h-[40px] sm:px-4 sm:text-sm"
                    disabled={forumLoadingMore}
                    onClick={() => void handleLoadMore()}
                  >
                    {forumLoadingMore
                      ? isRtl
                        ? 'جارٍ التحميل...'
                        : 'Loading...'
                      : isRtl
                        ? 'عرض المزيد من المنشورات'
                        : 'Load More Posts'}
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Sticky Community Sidebar: Popular Tags, New Members, Top Posts & Quick Discovery */}
        <aside
          aria-label={isRtl ? 'الشريط الجانبي للمجتمع' : 'Community Sticky Sidebar'}
          className="xl:col-span-4 xl:sticky xl:top-20 space-y-4 sm:space-y-5"
        >
          {/* 1. الوسوم الشائعة (Clickable Tags Cloud) */}
          <section {...cardTiltHandlers} className="ydc-code-card ydc-3d-card rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Hash className="w-4 h-4 text-[var(--ydc-accent-text)] shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[var(--ydc-text)] truncate">
                  {isRtl ? 'الوسوم الشائعة' : 'Popular Tags'}
                </h3>
              </div>
              {selectedTag ? (
                <button
                  type="button"
                  onClick={() => setSelectedTag('')}
                  className="text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
                >
                  {isRtl ? 'الكل' : 'Reset'}
                </button>
              ) : null}
            </div>

            {popularTags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {popularTags.map((item) => {
                  const isActive = selectedTag.toLowerCase() === item.tag.toLowerCase();
                  return (
                    <button
                      key={item.tag}
                      type="button"
                      onClick={() =>
                        setSelectedTag((prev) =>
                          prev.toLowerCase() === item.tag.toLowerCase() ? '' : item.tag,
                        )
                      }
                      aria-pressed={isActive}
                      className={`min-h-[32px] px-2.5 py-1 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                        isActive
                          ? 'ydc-cta-gradient border-transparent shadow-[var(--ydc-glow-accent)]'
                          : 'bg-[var(--ydc-bg)] border-[var(--ydc-border)] text-[var(--ydc-text-secondary)] hover:border-[var(--ydc-border-strong)] hover:text-[var(--ydc-text)]'
                      }`}
                    >
                      <span>{item.tag}</span>
                      <span className="text-[10px] opacity-75 tabular-nums-data">{item.count}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </section>

          {/* 2. أحدث الأعضاء (New Members) */}
          <section {...cardTiltHandlers} className="ydc-code-card ydc-3d-card rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <UsersRound className="w-4 h-4 text-[var(--ydc-accent-text)] shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[var(--ydc-text)] truncate">
                  {isRtl ? 'أحدث الأعضاء' : 'New Members'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('members')}
                className="text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{isRtl ? 'الأعضاء' : 'Directory'}</span>
                <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="divide-y divide-[var(--ydc-border)]">
              {newestMembers.map((member) => {
                const displayName = isRtl ? member.nameAr : member.nameEn;
                const roleLabel = isRtl ? member.roleTitleAr : member.roleTitleEn;
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => {
                      if (member.origin === 'supabase-session' && onNavigatePath && member.handle) {
                        onNavigatePath(`/u/${encodeURIComponent(member.handle)}`);
                      } else {
                        inspectMemberProfile(member.id, onNavigate);
                      }
                    }}
                    className="w-full py-2.5 first:pt-1 last:pb-0 flex items-center gap-2.5 text-start group/member cursor-pointer"
                  >
                    <AuthorAvatar name={displayName} avatarUrl={member.avatarUrl} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-[13px] font-bold text-[var(--ydc-text)] group-hover/member:text-[var(--ydc-accent-text)] truncate transition-colors">
                        {displayName}
                      </p>
                      <p className="text-[11px] text-[var(--ydc-text-muted)] truncate">
                        {roleLabel}
                      </p>
                    </div>
                    <ArrowUpLeft className="w-3.5 h-3.5 text-[var(--ydc-text-muted)] shrink-0 opacity-70 group-hover/member:opacity-100" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. أفضل المنشورات هذا الأسبوع (Top Posts This Week) */}
          <section {...cardTiltHandlers} className="ydc-code-card ydc-3d-card rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Flame className="w-4 h-4 text-[#f59e0b] shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[var(--ydc-text)] truncate">
                  {isRtl ? 'أفضل المنشورات هذا الأسبوع' : 'Top Posts This Week'}
                </h3>
              </div>
            </div>

            <div className="divide-y divide-[var(--ydc-border)]">
              {topPosts.map((post, index) => {
                const author = membersById.get(post.authorId);
                const authorName = author ? (isRtl ? author.nameAr : author.nameEn) : 'Yemen Devs';
                const likesTotal = post.likesCount + (likedPostIds.has(post.id) ? 1 : 0);
                const commentsTotal =
                  post.commentsCount + (extraCommentsCountByPost.get(post.id) ?? 0);

                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => {
                      if (onNavigatePath) {
                        onNavigatePath(`/posts/${encodeURIComponent(post.id)}`);
                      } else {
                        setActiveThreadPostId(post.id);
                      }
                    }}
                    className="w-full py-3 first:pt-1 last:pb-0 text-start space-y-1.5 group/top cursor-pointer"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-md bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)] text-[11px] font-extrabold tabular-nums-data flex items-center justify-center shrink-0 mt-0.5">
                        {index + 1}
                      </span>
                      <p className="text-xs sm:text-[13px] font-bold text-[var(--ydc-text)] group-hover/top:text-[var(--ydc-accent-text)] leading-snug line-clamp-2 transition-colors">
                        {stripCodeFromMarkdown(post.title)}
                      </p>
                    </div>
                    <div className="ps-7 flex items-center justify-between gap-2 text-[11px] text-[var(--ydc-text-muted)]">
                      <span className="truncate">{authorName}</span>
                      <span className="inline-flex items-center gap-2.5 shrink-0 tabular-nums-data">
                        <span className="inline-flex items-center gap-1">
                          <Heart className="w-3 h-3" aria-hidden="true" />
                          {likesTotal}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="w-3 h-3" aria-hidden="true" />
                          {commentsTotal}
                        </span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. مشاريع ومختبر المطور (Visual Quick Highlights) */}
          <section {...cardTiltHandlers} className="ydc-code-card ydc-3d-card rounded-2xl p-4 sm:p-5 space-y-4 group">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <FolderGit2 className="w-4 h-4 text-[var(--ydc-accent-text)] shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[var(--ydc-text)] truncate">
                  {isRtl ? 'مشاريع مختارة' : 'Featured Projects'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{isRtl ? 'الكل' : 'All'}</span>
                <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="block w-full text-start cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
              aria-label={isRtl ? 'استعراض معرض المشاريع' : 'Browse projects showcase'}
            >
              <ResilientMediaFrame
                src={PROJECTS_SHOWCASE_IMAGE}
                alt={
                  isRtl
                    ? 'محطة عمل هندسية تعرض بنية مشروع برمجي'
                    : 'Developer laptop showing system architecture and code'
                }
                aspectClass="aspect-[16/9]"
              />
            </button>

            <div className="divide-y divide-[var(--ydc-border)]">
              {projects.slice(0, 3).map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => onNavigate('projects')}
                  className="w-full py-2.5 first:pt-1 flex items-center justify-between gap-2 text-start text-xs sm:text-sm font-semibold text-[var(--ydc-text)] hover:text-[var(--ydc-accent-text)] transition-colors cursor-pointer"
                >
                  <span className="truncate">{stripCodeFromMarkdown(proj.name)}</span>
                  <ArrowUpLeft className="w-3.5 h-3.5 text-[var(--ydc-text-muted)] shrink-0" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => onNavigate('lab')}
                className="w-full pt-3 pb-0 flex items-center justify-between gap-2 text-start text-xs sm:text-sm font-semibold text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{isRtl ? `مختبر المطور (${labTools.length} أداة)` : `Developer Lab (${labTools.length} tools)`}</span>
                </span>
                <ArrowUpLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
