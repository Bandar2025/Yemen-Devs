import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpLeft,
  BookOpen,
  Cpu,
  FolderGit2,
  HelpCircle,
  PenSquare,
  Rocket,
  Send,
  Sparkles,
  UserPlus,
  Wrench,
  X,
} from 'lucide-react';
import {
  AuthorAvatar,
  BrandMark,
  Button,
  Card,
  DemoNoticeBanner,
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

interface HomeFeedPageProps {
  readonly onNavigate: (id: RouteId) => void;
  readonly onNavigatePath?: (path: string) => void;
  readonly autoOpenComposerKey?: number;
}

export const HomeFeedPage: React.FC<HomeFeedPageProps> = ({
  onNavigate,
  onNavigatePath,
  autoOpenComposerKey = 0,
}) => {
  const {
    isRtl,
    useCases,
    accessBoundary,
    posts,
    projects,
    tools,
    aiUpdates,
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

  const previewMember = membersById.get(accessBoundary.previewProfileId);
  const memberName = session.isAuthenticated && session.user
    ? session.user.displayName
    : previewMember
      ? isRtl
        ? previewMember.nameAr
        : previewMember.nameEn
      : isRtl
        ? 'طارق الحربي'
        : 'Tariq Al-Harbi';

  const openQuestions = useMemo(
    () => posts.filter((p) => p.kind === 'question' && p.questionStatus === 'open').slice(0, 3),
    [posts],
  );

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

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-6 min-w-0">
          {/* Visitor Hero vs Signed-in Member Welcome */}
          {!session.isAuthenticated ? (
            <Card
              as="section"
              aria-label={isRtl ? 'مقدمة منصة Yemen Devs' : 'Yemen Devs Overview'}
              className="space-y-5 bg-gradient-to-br from-indigo-50/90 via-white/95 to-white dark:from-[#8c94ff]/12 dark:via-[#1c2030]/92 dark:to-[#1c2030]/92 border-indigo-200/75 dark:border-[#8c94ff]/25"
            >
              <div className="flex items-start gap-4 min-w-0">
                <BrandMark size="lg" />
                <div className="min-w-0 text-start space-y-1.5">
                  <p className="ydc-font-display text-xs font-bold tracking-wide text-[var(--ydc-accent-text)]" dir="ltr">
                    YEMEN DEVS · ملتقى مبرمجي اليمن والعرب
                  </p>
                  <h2 className="ydc-page-title text-[var(--ydc-text)]">
                    {isRtl
                      ? 'مساحة تجمع المبرمجين اليمنيين والعرب، وتحوّل المعرفة إلى مشاريع'
                      : 'Where Yemeni & Arab developers turn knowledge into production projects'}
                  </h2>
                  <p className="ydc-body-text text-[var(--ydc-text-secondary)]">
                    {isRtl
                      ? 'منصة هندسية متكاملة تجمع النقاشات التقنية، معرض المشاريع مفتوحة المصدر، خرائط التعلم، ومختبر المطور بالأدوات التفاعلية والمرشد الذكي.'
                      : 'An integrated engineering platform uniting Q&A discussions, open-source projects, career roadmaps, and an interactive Developer Lab.'}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--ydc-border)] grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('projects')}
                  className="p-2.5 rounded-xl hover:bg-[var(--ydc-surface-muted)]/70 text-start transition-colors cursor-pointer space-y-1 focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
                >
                  <FolderGit2 className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
                  <p className="text-xs font-bold text-[var(--ydc-text)]">
                    {isRtl ? 'المشاريع والتعاون' : 'Projects'}
                  </p>
                  <p className="text-[11px] text-[var(--ydc-text-muted)] leading-snug">
                    {isRtl ? 'انشر مشروعك وساهم' : 'Build & collaborate'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('tools')}
                  className="p-2.5 rounded-xl hover:bg-[var(--ydc-surface-muted)]/70 text-start transition-colors cursor-pointer space-y-1 focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
                >
                  <Wrench className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
                  <p className="text-xs font-bold text-[var(--ydc-text)]">
                    {isRtl ? 'مختبر المطور' : 'Developer Lab'}
                  </p>
                  <p className="text-[11px] text-[var(--ydc-text-muted)] leading-snug">
                    {isRtl ? '10 أدوات + أفكار + AI' : '10 tools + Idea Lab'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('learning')}
                  className="p-2.5 rounded-xl hover:bg-[var(--ydc-surface-muted)]/70 text-start transition-colors cursor-pointer space-y-1 focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
                >
                  <BookOpen className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
                  <p className="text-xs font-bold text-[var(--ydc-text)]">
                    {isRtl ? 'التعلم والخرائط' : 'Learning Hub'}
                  </p>
                  <p className="text-[11px] text-[var(--ydc-text-muted)] leading-snug">
                    {isRtl ? 'مسارات وتحديات يومية' : 'Roadmaps & challenges'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('qa')}
                  className="p-2.5 rounded-xl hover:bg-[var(--ydc-surface-muted)]/70 text-start transition-colors cursor-pointer space-y-1 focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
                >
                  <HelpCircle className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
                  <p className="text-xs font-bold text-[var(--ydc-text)]">
                    {isRtl ? 'الأسئلة والنقاشات' : 'Q&A & RFCs'}
                  </p>
                  <p className="text-[11px] text-[var(--ydc-text-muted)] leading-snug">
                    {isRtl ? 'استشر مجتمع المهندسين' : 'Peer troubleshooting'}
                  </p>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--ydc-border)]">
                <div className="flex flex-wrap items-center gap-2">
                  {onNavigatePath ? (
                    <Button
                      variant="primary"
                      size="sm"
                      className="ydc-cta-gradient"
                      onClick={() => onNavigatePath('/register')}
                    >
                      <UserPlus className="w-4 h-4" aria-hidden="true" />
                      <span>{isRtl ? 'انضم للمجتمع' : 'Join Community'}</span>
                    </Button>
                  ) : null}
                  <Button variant="secondary" size="sm" onClick={() => onNavigate('projects')}>
                    <Rocket className="w-4 h-4" aria-hidden="true" />
                    <span>{isRtl ? 'استكشف المشاريع' : 'Explore Projects'}</span>
                  </Button>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setComposerExpanded(true)}
                >
                  <PenSquare className="w-4 h-4" aria-hidden="true" />
                  <span>{isRtl ? 'تجربة النشر السريع' : 'Quick Post Preview'}</span>
                </Button>
              </div>
            </Card>
          ) : (
            <Card
              as="section"
              aria-label={isRtl ? 'ترحيب العضو' : 'Member Welcome'}
              className="bg-gradient-to-br from-indigo-50/90 via-white/95 to-white dark:from-[#8c94ff]/12 dark:via-[#1c2030]/92 dark:to-[#1c2030]/92 border-indigo-200/75 dark:border-[#8c94ff]/25"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <BrandMark size="lg" />
                  <div className="min-w-0 text-start space-y-1">
                    <p className="ydc-font-display text-xs font-bold tracking-wide text-[var(--ydc-accent-text)]" dir="ltr">
                      YEMEN DEVS · ملتقى مبرمجي اليمن
                    </p>
                    <h2 className="ydc-page-title text-[var(--ydc-text)]">
                      {isRtl ? `أهلاً بك يا ${memberName}` : `Welcome back, ${memberName}`}
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--ydc-text-muted)] leading-relaxed">
                      {isRtl
                        ? 'البيت الهندسي للمبرمجين ومهندسي الأنظمة والذكاء الاصطناعي في اليمن والمهجر'
                        : 'Engineering home for Yemeni software developers, builders, and AI practitioners'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => onNavigate('profile')}>
                    {isRtl ? 'مساحتي' : 'Space'}
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => onNavigate('projects')}>
                    {isRtl ? 'المشاريع' : 'Projects'}
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => onNavigate('tools')}>
                    {isRtl ? 'المختبر' : 'Lab'}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    className="ydc-cta-gradient"
                    onClick={() => setComposerExpanded(true)}
                  >
                    <PenSquare className="w-4 h-4" aria-hidden="true" />
                    <span>{isRtl ? 'منشور جديد' : 'New Post'}</span>
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {!session.isAuthenticated ? (
            <DemoNoticeBanner
              title={isRtl ? 'وضع المعاينة التفاعلية' : 'Interactive Preview'}
              message={isRtl ? accessBoundary.noticeAr : accessBoundary.noticeEn}
            />
          ) : null}

          {/* Smart Expandable Local-Draft Composer */}
          <div ref={composerSectionRef}>
          <Card as="section" aria-label={isRtl ? 'إنشاء منشور تجريبي' : 'Create Local Post'}>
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
                      <span className="text-[11px] font-medium text-[var(--ydc-accent-text)]">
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
                    <Button type="submit" variant="primary" size="md">
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>{isRtl ? 'نشر المعاينة' : 'Publish Preview'}</span>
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
          </Card>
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

        {/* Discovery Rail */}
        <aside
          aria-label={isRtl ? 'بطاقات الاكتشاف السريع' : 'Discovery Rail'}
          className="xl:col-span-4 space-y-6"
        >
          {/* Open Questions Widget */}
          {openQuestions.length > 0 ? (
            <Card>
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--ydc-border)]">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-[var(--ydc-text)]">
                    {isRtl ? 'أسئلة بانتظار إجابة' : 'Open Engineering Q&A'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('qa')}
                  className="text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>{isRtl ? 'الأسئلة' : 'Q&A'}</span>
                  <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="divide-y divide-[var(--ydc-border)]">
                {openQuestions.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onNavigate('qa')}
                    className="w-full text-start py-3 first:pt-3 last:pb-0 hover:opacity-85 transition-opacity cursor-pointer"
                  >
                    <p className="text-sm font-semibold text-[var(--ydc-text)] line-clamp-2 leading-snug">
                      {q.title}
                    </p>
                    <p className="mt-1 text-[11px] font-mono text-[var(--ydc-text-muted)]">
                      {q.environmentStack || q.tags.slice(0, 2).join(' · ')}
                    </p>
                  </button>
                ))}
              </div>
            </Card>
          ) : null}

          <Card>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--ydc-border)]">
              <div className="flex items-center gap-2">
                <FolderGit2 className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[var(--ydc-text)]">
                  {isRtl ? 'مشاريع تستحق المتابعة' : 'Featured Projects'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{isRtl ? 'الكل' : 'All'}</span>
                <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="divide-y divide-[var(--ydc-border)]">
              {projects.slice(0, 3).map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => onNavigate('projects')}
                  className="w-full text-start py-3.5 first:pt-3.5 last:pb-0 hover:opacity-85 transition-opacity cursor-pointer"
                >
                  <p className="text-sm font-semibold text-[var(--ydc-text)]">{proj.name}</p>
                  <p className="mt-1 text-xs text-[var(--ydc-text-secondary)] line-clamp-2 leading-relaxed">
                    {isRtl ? proj.summaryAr : proj.summaryEn}
                  </p>
                  <p className="mt-1.5 text-[11px] text-[var(--ydc-text-muted)] font-mono-tabular" dir="ltr">
                    {proj.stack.join(' · ')}
                  </p>
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--ydc-border)]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[var(--ydc-text)]">
                  {isRtl ? 'أدوات من المختبر' : 'Developer Lab Picks'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tools')}
                className="text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{isRtl ? 'المختبر' : 'Lab'}</span>
                <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="divide-y divide-[var(--ydc-border)]">
              {tools.slice(0, 3).map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onNavigate('tools')}
                  className="w-full text-start py-3.5 first:pt-3.5 last:pb-0 hover:opacity-85 transition-opacity cursor-pointer"
                >
                  <p className="text-sm font-semibold text-[var(--ydc-text)]">{tool.name}</p>
                  <p className="mt-1 text-xs text-[var(--ydc-text-secondary)]">
                    {isRtl ? tool.categoryAr : tool.categoryEn} ·{' '}
                    {isRtl ? tool.bestForAr : tool.bestForEn}
                  </p>
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--ydc-border)]">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[var(--ydc-text)]">
                  {isRtl ? 'تحديثات الذكاء الاصطناعي' : 'AI & Tech Radar'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('ai-updates')}
                className="text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{isRtl ? 'المزيد' : 'More'}</span>
                <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="divide-y divide-[var(--ydc-border)]">
              {aiUpdates.slice(0, 2).map((upd) => (
                <button
                  key={upd.id}
                  type="button"
                  onClick={() => onNavigate('ai-updates')}
                  className="w-full text-start py-3.5 first:pt-3.5 last:pb-0 hover:opacity-85 transition-opacity cursor-pointer"
                >
                  <p className="text-sm font-medium text-[var(--ydc-text)] leading-snug">
                    {isRtl ? upd.titleAr : upd.titleEn}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--ydc-text-muted)]">
                    {upd.sourceName} · {isRtl ? upd.publishedLabelAr : upd.publishedLabelEn}
                  </p>
                </button>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
};
