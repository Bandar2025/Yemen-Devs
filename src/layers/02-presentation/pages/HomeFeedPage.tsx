import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpLeft,
  BookOpen,
  Bot,
  Cpu,
  FolderGit2,
  HelpCircle,
  Layers,
  PenSquare,
  Rocket,
  Send,
  UserPlus,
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
} from '../../03-design-system';
import { useAuth, useCommunityState } from '../../04-ui-state';
import type { FeedSortTab, PostKind, RouteId } from '../../08-domain';
import { PostCard } from '../components/PostCard';
import { ResilientMediaFrame } from '../components/ResilientMediaFrame';

interface HomeFeedPageProps {
  readonly onNavigate: (id: RouteId) => void;
  readonly onNavigatePath?: (path: string) => void;
  readonly autoOpenComposerKey?: number;
}

const HERO_WORKSPACE_IMAGE = '/src/assets/images/hero_coding_workspace_1796602925433.jpg';
const PROJECTS_SHOWCASE_IMAGE = '/src/assets/images/featured_project_showcase_1796602926050.jpg';
const LAB_ATELIER_IMAGE = '/src/assets/images/developer_lab_atelier_1796602925400.jpg';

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
    membersById,
    globalSearch,
    setGlobalSearch,
    likedPostIds,
    extraCommentsCountByPost,
    submitLocalPost,
  } = useCommunityState();
  const { session } = useAuth();

  const [tab, setTab] = useState<FeedSortTab>('latest');
  const [isTabLoading, setIsTabLoading] = useState(false);
  const [visibleCount, setVisibleCount] = useState(6);
  const [composerExpanded, setComposerExpanded] = useState(false);
  const [postKind, setPostKind] = useState<PostKind>('feed');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [draftSavedNotice, setDraftSavedNotice] = useState(false);
  const [formErrors, setFormErrors] = useState<readonly string[]>([]);
  const composerSectionRef = useRef<HTMLDivElement | null>(null);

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
    setVisibleCount(6);
    setIsTabLoading(true);
    window.setTimeout(() => setIsTabLoading(false), 140);
  };

  useEffect(() => {
    setVisibleCount(6);
  }, [globalSearch]);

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

  const feedPosts = useMemo(
    () =>
      useCases.queryHomeFeed({
        allPosts: posts,
        tab,
        query: globalSearch,
        likedPostIds,
        extraCommentsByPost: extraCommentsCountByPost,
      }),
    [useCases, posts, tab, globalSearch, likedPostIds, extraCommentsCountByPost],
  );

  const visibleFeedPosts = useMemo(
    () => feedPosts.slice(0, visibleCount),
    [feedPosts, visibleCount],
  );

  const handlePublishDemo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitLocalPost({
      kind: postKind,
      title,
      body,
      tagsRaw,
    });
    if (!res.ok) {
      setFormErrors(res.errors);
      return;
    }
    setFormErrors([]);
    setTitle('');
    setBody('');
    setTagsRaw('');
    setDraftSavedNotice(false);
    setComposerExpanded(false);
  };

  const handleClearDraft = () => {
    setTitle('');
    setBody('');
    setTagsRaw('');
    setFormErrors([]);
    setDraftSavedNotice(false);
    useCases.clearSavedDraft();
    setComposerExpanded(false);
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
    <div className="space-y-6">
      {/* Showcase Hero Card: Clean Headline + Actions + Cinematic Coding Workspace */}
      <section
        aria-label={
          session.isAuthenticated
            ? isRtl
              ? 'ترحيب العضو'
              : 'Member Welcome'
            : isRtl
              ? 'مقدمة منصة Yemen Devs'
              : 'Yemen Devs Overview'
        }
        className="ydc-showcase-hero rounded-2xl p-5 sm:p-7 group"
      >
        <div aria-hidden="true" className="ydc-hero-grid-veil pointer-events-none absolute inset-0" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between gap-6 min-w-0 text-start">
            <div className="flex items-start gap-4 min-w-0">
              <BrandMark size="lg" />
              <h2 className="text-2xl sm:text-3xl font-bold leading-[1.35] text-[var(--ydc-text)] max-w-2xl">
                {session.isAuthenticated
                  ? isRtl
                    ? `أهلاً بك يا ${memberName}`
                    : `Welcome back, ${memberName}`
                  : isRtl
                    ? 'مساحة تجمع المبرمجين اليمنيين والعرب، وتحوّل المعرفة إلى مشاريع'
                    : 'Where Yemeni & Arab developers turn knowledge into production projects'}
              </h2>
            </div>

            {!session.isAuthenticated ? (
              <div className="flex flex-wrap items-center gap-2.5">
                {onNavigatePath ? (
                  <Button
                    variant="primary"
                    size="md"
                    className="ydc-cta-gradient"
                    onClick={() => onNavigatePath('/register')}
                  >
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>{isRtl ? 'انضم للمجتمع' : 'Join Community'}</span>
                  </Button>
                ) : null}
                <Button variant="secondary" size="md" onClick={() => onNavigate('projects')}>
                  <Rocket className="w-4 h-4" aria-hidden="true" />
                  <span>{isRtl ? 'استكشف المشاريع' : 'Explore Projects'}</span>
                </Button>
                <Button variant="ghost" size="md" onClick={() => setComposerExpanded(true)}>
                  <PenSquare className="w-4 h-4" aria-hidden="true" />
                  <span>{isRtl ? 'منشور جديد' : 'New Post'}</span>
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant="primary"
                  size="md"
                  className="ydc-cta-gradient"
                  onClick={() => setComposerExpanded(true)}
                >
                  <PenSquare className="w-4 h-4" aria-hidden="true" />
                  <span>{isRtl ? 'منشور جديد' : 'New Post'}</span>
                </Button>
                <Button variant="secondary" size="md" onClick={() => onNavigate('projects')}>
                  <Rocket className="w-4 h-4" aria-hidden="true" />
                  <span>{isRtl ? 'المشاريع' : 'Projects'}</span>
                </Button>
                <Button variant="secondary" size="md" onClick={() => onNavigate('lab')}>
                  <Wrench className="w-4 h-4" aria-hidden="true" />
                  <span>{isRtl ? 'المختبر' : 'Lab'}</span>
                </Button>
                <Button variant="ghost" size="md" onClick={() => onNavigate('profile')}>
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
              aspectClass="aspect-[16/9] lg:aspect-auto lg:h-full lg:min-h-[210px]"
            />
          </div>
        </div>
      </section>

      {/* Compact Horizontal Shortcut Dock */}
      <nav
        aria-label={isRtl ? 'اختصارات المنصة السريعة' : 'Quick platform shortcuts'}
        className="ydc-shortcut-dock rounded-2xl p-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
      >
        {shortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="min-h-[42px] px-4 py-2 rounded-xl flex items-center justify-center gap-2 sm:flex-1 text-xs sm:text-sm font-semibold text-[var(--ydc-text-secondary)] hover:text-[var(--ydc-text)] hover:bg-[var(--ydc-surface-muted)] hover:shadow-[var(--ydc-glow-accent)] transition-[background-color,color,box-shadow] duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
            >
              <Icon className="w-4 h-4 text-[var(--ydc-accent-text)] shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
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
              aria-label={isRtl ? 'إنشاء منشور تجريبي' : 'Create Local Post'}
              className="ydc-code-card rounded-2xl p-4 sm:p-5"
            >
              {!composerExpanded ? (
                <div className="flex items-center gap-3">
                  <AuthorAvatar name={memberName} size="sm" />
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
                <form onSubmit={handlePublishDemo} className="space-y-4">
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
                      <Button type="submit" variant="primary" size="md" className="ydc-cta-gradient">
                        <Send className="w-4 h-4" aria-hidden="true" />
                        <span>{isRtl ? 'نشر المشاركة' : 'Publish Post'}</span>
                      </Button>
                    </div>
                  </div>

                  <ErrorAlert
                    title={isRtl ? 'تعذر معاينة النشر' : 'Validation Error'}
                    errors={formErrors}
                    onDismiss={() => setFormErrors([])}
                  />
                </form>
              )}
            </section>
          </div>

          {/* Feed Tabs & Active Search Indicator */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedTabs<FeedSortTab>
              ariaLabel={isRtl ? 'ترتيب موجز المنشورات' : 'Feed sorting tabs'}
              value={tab}
              onChange={handleTabChange}
              options={[
                { id: 'latest', label: isRtl ? 'أحدث المنشورات' : 'Latest' },
                { id: 'following', label: isRtl ? 'المتابَعة' : 'Following' },
                { id: 'active', label: isRtl ? 'الأكثر نشاطًا' : 'Most Active' },
              ]}
            />
            <div className="flex items-center gap-2 text-xs text-[var(--ydc-text-muted)] tabular-nums-data">
              {globalSearch ? (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  className="text-[var(--ydc-accent-text)] font-medium hover:underline cursor-pointer"
                >
                  {isRtl ? `مسح فلتر "${globalSearch}"` : `Clear "${globalSearch}"`}
                </button>
              ) : null}
              <span>{isRtl ? `${feedPosts.length} عناصر` : `${feedPosts.length} items`}</span>
            </div>
          </div>

          {/* Loading / Empty / Populated Feed States */}
          {isTabLoading ? (
            <div className="space-y-4">
              <SkeletonBlock lines={3} />
              <SkeletonBlock lines={3} />
            </div>
          ) : feedPosts.length === 0 ? (
            <EmptyState
              title={isRtl ? 'لا توجد منشورات مطابقة' : 'No matching posts'}
              description={
                isRtl
                  ? 'جرّب تعديل كلمات البحث أو التبديل بين تبويبات الموجز.'
                  : 'Try adjusting your search query or switching feed tabs.'
              }
              actionLabel={isRtl ? 'إعادة ضبط البحث والفلاتر' : 'Reset search & filters'}
              onAction={() => {
                setGlobalSearch('');
                setTab('latest');
              }}
            />
          ) : (
            <div className="space-y-4">
              {visibleFeedPosts.map((post) => (
                <PostCard key={post.id} post={post} onNavigate={onNavigate} />
              ))}

              {feedPosts.length > visibleCount ? (
                <div className="pt-2 flex justify-center">
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={() => setVisibleCount((prev) => prev + 6)}
                  >
                    {isRtl
                      ? `عرض المزيد (${feedPosts.length - visibleCount})`
                      : `Load More (${feedPosts.length - visibleCount})`}
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Light 2-Card Visual Discovery Rail */}
        <aside
          aria-label={isRtl ? 'بطاقات الاكتشاف السريع' : 'Discovery Rail'}
          className="xl:col-span-4 space-y-5"
        >
          {/* Card 1: Featured Projects */}
          <section className="ydc-code-card rounded-2xl p-4 sm:p-5 space-y-4 group">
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
                aspectClass="aspect-[4/3]"
              />
            </button>

            <div className="divide-y divide-[var(--ydc-border)]">
              {projects.slice(0, 3).map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => onNavigate('projects')}
                  className="w-full py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-2 text-start text-sm font-semibold text-[var(--ydc-text)] hover:text-[var(--ydc-accent-text)] transition-colors cursor-pointer"
                >
                  <span className="truncate">{proj.name}</span>
                  <ArrowUpLeft className="w-3.5 h-3.5 text-[var(--ydc-text-muted)] shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>

          {/* Card 2: Developer Lab & AI */}
          <section className="ydc-code-card rounded-2xl p-4 sm:p-5 space-y-4 group">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Cpu className="w-4 h-4 text-[var(--ydc-accent-text)] shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[var(--ydc-text)] truncate">
                  {isRtl ? 'مختبر المطور والـ AI' : 'Developer Lab & AI'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('lab')}
                className="text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{isRtl ? 'المختبر' : 'Lab'}</span>
                <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('lab')}
              className="block w-full text-start cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
              aria-label={isRtl ? 'فتح مختبر المطور' : 'Open developer lab'}
            >
              <ResilientMediaFrame
                src={LAB_ATELIER_IMAGE}
                alt={
                  isRtl
                    ? 'بيئة برمجة نظيفة وأدوات مختبر المطور'
                    : 'Clean modern programming desk and developer tools'
                }
                aspectClass="aspect-[4/3]"
              />
            </button>

            <div className="divide-y divide-[var(--ydc-border)]">
              {labTools.slice(0, 2).map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onNavigate('lab')}
                  className="w-full py-3 first:pt-1 flex items-center justify-between gap-2 text-start text-sm font-semibold text-[var(--ydc-text)] hover:text-[var(--ydc-accent-text)] transition-colors cursor-pointer"
                >
                  <span className="truncate">{isRtl ? tool.nameAr : tool.nameEn}</span>
                  <ArrowUpLeft className="w-3.5 h-3.5 text-[var(--ydc-text-muted)] shrink-0" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => onNavigate('ai-updates')}
                className="w-full pt-3 pb-0 flex items-center justify-between gap-2 text-start text-sm font-semibold text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
              >
                <span>{isRtl ? 'رادار تحديثات الذكاء الاصطناعي' : 'AI & Tech Radar'}</span>
                <ArrowUpLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
