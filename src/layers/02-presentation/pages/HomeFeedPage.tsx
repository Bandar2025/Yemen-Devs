import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpLeft, Cpu, FolderGit2, Send, Wrench } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import {
  Button,
  Card,
  DemoNoticeBanner,
  EmptyState,
  Input,
  SegmentedTabs,
  Textarea,
} from '../../03-design-system';
import type { FeedSortTab, RouteId } from '../../08-domain';
import { PostCard } from '../components/PostCard';

export const HomeFeedPage: React.FC<{ readonly onNavigate: (id: RouteId) => void }> = ({
  onNavigate,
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

  const [tab, setTab] = useState<FeedSortTab>('latest');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [draftSavedNotice, setDraftSavedNotice] = useState(false);
  const [formErrors, setFormErrors] = useState<readonly string[]>([]);

  const previewMember = membersById.get(accessBoundary.previewProfileId);

  useEffect(() => {
    const saved = useCases.loadSavedDraft();
    if (saved && saved.kind === 'feed') {
      setTitle(saved.title);
      setBody(saved.body);
      setTagsRaw(saved.tagsRaw);
    }
  }, [useCases]);

  useEffect(() => {
    if (!title && !body && !tagsRaw) return;
    const timer = window.setTimeout(() => {
      useCases.persistDraft({ kind: 'feed', title, body, tagsRaw });
      setDraftSavedNotice(true);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [title, body, tagsRaw, useCases]);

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

  const handlePublishDemo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitLocalPost({
      kind: 'feed',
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
  };

  return (
    <div className="space-y-6">
      <DemoNoticeBanner
        title={isRtl ? 'بيئة المرحلة الأولى (Demo Preview)' : 'Phase 1 UI Preview'}
        message={isRtl ? accessBoundary.noticeAr : accessBoundary.noticeEn}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-5 min-w-0">
          <Card as="section" aria-label={isRtl ? 'ترحيب بالعضو' : 'Member Welcome'}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[var(--ydc-accent-text)]">
                  {isRtl ? 'أهلاً بك في ملتقى مبرمجي اليمن' : 'Welcome to Yemen Developers Community'}
                </p>
                <h2 className="mt-1 text-lg sm:text-xl font-bold text-[var(--ydc-text)]">
                  {isRtl
                    ? `مرحبًا ${previewMember?.nameAr ?? 'طارق'} — استكشف نقاشات ومشاريع المجتمع`
                    : `Hello ${previewMember?.nameEn ?? 'Tariq'} — Explore community threads & builds`}
                </h2>
              </div>
              <Button variant="secondary" size="sm" onClick={() => onNavigate('qa')}>
                {isRtl ? 'تصفح الأسئلة المفتوحة' : 'Browse Open Q&A'}
              </Button>
            </div>
          </Card>

          <Card as="section" aria-label={isRtl ? 'إنشاء منشور تجريبي' : 'Create Local Post'}>
            <form onSubmit={handlePublishDemo} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'شارك تجربة أو فكرة تقنية (معاينة محلية)' : 'Share an engineering note (Local Preview)'}
                </h3>
                {draftSavedNotice ? (
                  <span className="text-[11px] text-[var(--ydc-text-muted)]">
                    {isRtl ? 'تم حفظ المسودة محليًا' : 'Draft saved locally'}
                  </span>
                ) : null}
              </div>

              <Input
                id="home-post-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isRtl
                    ? 'عنوان واضح ومحدد للمشاركة...'
                    : 'Clear, specific title for your note...'
                }
                aria-label={isRtl ? 'عنوان المنشور' : 'Post title'}
              />

              <Textarea
                id="home-post-body"
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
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
                      isRtl ? 'وسوم مفصولة بفاصلة: TypeScript, RTL, PostgreSQL' : 'Tags: TypeScript, RTL, PostgreSQL'
                    }
                    aria-label={isRtl ? 'الوسوم' : 'Tags'}
                  />
                </div>
                <Button type="submit" variant="primary" size="md">
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>{isRtl ? 'معاينة النشر محليًا' : 'Preview Locally'}</span>
                </Button>
              </div>

              {formErrors.length > 0 ? (
                <div role="alert" className="text-xs text-[var(--ydc-error-text)] space-y-1">
                  {formErrors.map((err) => (
                    <p key={err}>{err}</p>
                  ))}
                </div>
              ) : null}
            </form>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedTabs<FeedSortTab>
              ariaLabel={isRtl ? 'ترتيب موجز المنشورات' : 'Feed sorting tabs'}
              value={tab}
              onChange={setTab}
              options={[
                { id: 'latest', label: isRtl ? 'أحدث المنشورات' : 'Latest' },
                { id: 'following', label: isRtl ? 'المتابَعة' : 'Following' },
                { id: 'active', label: isRtl ? 'الأكثر نشاطًا' : 'Most Active' },
              ]}
            />
            <span className="text-xs text-[var(--ydc-text-muted)] tabular-nums-data">
              {isRtl ? `${feedPosts.length} عناصر معروضة` : `${feedPosts.length} items shown`}
            </span>
          </div>

          {feedPosts.length === 0 ? (
            <EmptyState
              title={isRtl ? 'لا توجد منشورات مطابقة' : 'No matching posts'}
              description={
                isRtl
                  ? 'جرّب تعديل كلمات البحث أو التبديل بين تبويبات الموجز.'
                  : 'Try adjusting your search query or switching feed tabs.'
              }
              actionLabel={isRtl ? 'إعادة ضبط البحث' : 'Reset search'}
              onAction={() => {
                setGlobalSearch('');
                setTab('latest');
              }}
            />
          ) : (
            <div className="space-y-4">
              {feedPosts.map((post) => (
                <PostCard key={post.id} post={post} onNavigate={onNavigate} />
              ))}
            </div>
          )}
        </div>

        <aside
          aria-label={isRtl ? 'بطاقات الاكتشاف السريع' : 'Discovery Rail'}
          className="xl:col-span-4 space-y-5"
        >
          <Card>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--ydc-border)]">
              <div className="flex items-center gap-2">
                <FolderGit2 className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'مشاريع تستحق المتابعة' : 'Featured Projects'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="text-xs font-medium text-[var(--ydc-accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{isRtl ? 'الكل' : 'All'}</span>
                <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="divide-y divide-[var(--ydc-border)]">
              {projects.slice(0, 3).map((proj) => (
                <div key={proj.id} className="py-3 first:pt-3 last:pb-0">
                  <p className="text-sm font-semibold text-[var(--ydc-text)]">{proj.name}</p>
                  <p className="mt-1 text-xs text-[var(--ydc-text-secondary)] line-clamp-2">
                    {isRtl ? proj.summaryAr : proj.summaryEn}
                  </p>
                  <p className="mt-1.5 text-[11px] text-[var(--ydc-text-muted)] font-mono-tabular">
                    {proj.stack.join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--ydc-border)]">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'أدوات من المكتبة' : 'Tools Library Picks'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tools')}
                className="text-xs font-medium text-[var(--ydc-accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{isRtl ? 'تصفح' : 'Browse'}</span>
                <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="divide-y divide-[var(--ydc-border)]">
              {tools.slice(0, 3).map((tool) => (
                <div key={tool.id} className="py-3 first:pt-3 last:pb-0">
                  <p className="text-sm font-semibold text-[var(--ydc-text)]">{tool.name}</p>
                  <p className="mt-1 text-xs text-[var(--ydc-text-secondary)]">
                    {isRtl ? tool.categoryAr : tool.categoryEn} · {isRtl ? tool.bestForAr : tool.bestForEn}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--ydc-border)]">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'تحديثات الذكاء الاصطناعي' : 'AI & Tech Radar'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('ai-updates')}
                className="text-xs font-medium text-[var(--ydc-accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{isRtl ? 'المزيد' : 'More'}</span>
                <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="divide-y divide-[var(--ydc-border)]">
              {aiUpdates.slice(0, 2).map((upd) => (
                <div key={upd.id} className="py-3 first:pt-3 last:pb-0">
                  <p className="text-sm font-medium text-[var(--ydc-text)] leading-snug">
                    {isRtl ? upd.titleAr : upd.titleEn}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--ydc-text-muted)]">
                    {upd.sourceName} · {isRtl ? upd.publishedLabelAr : upd.publishedLabelEn}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
};
