import React, { useMemo, useState } from 'react';
import { Bookmark, MessageSquarePlus, MessagesSquare } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import {
  AuthorAvatar,
  Button,
  Card,
  EmptyState,
  ErrorAlert,
  Input,
  PageHeader,
  SegmentedTabs,
  SkeletonBlock,
  Textarea,
  usePointerTilt3D,
} from '../../03-design-system';
import { stripCodeFromMarkdown, type RouteId } from '../../08-domain';
import { SafeMarkdown } from '../components/SafeMarkdown';

interface DiscussionsPageProps {
  readonly onNavigate: (id: RouteId) => void;
  readonly onNavigatePath?: (path: string) => void;
}

export const DiscussionsPage: React.FC<DiscussionsPageProps> = ({
  onNavigate,
  onNavigatePath,
}) => {
  const {
    isRtl,
    useCases,
    posts,
    membersById,
    globalSearch,
    setActiveThreadPostId,
    extraCommentsCountByPost,
    publishForumPost,
    forumLoading,
    forumLoadingMore,
    hasMorePosts,
    loadMorePosts,
    inspectMemberProfile,
    bookmarkedIds,
    toggleBookmark,
  } = useCommunityState();

  const [category, setCategory] = useState('all');
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagsRaw, setTagsRaw] = useState('Architecture, RFC');
  const [errors, setErrors] = useState<readonly string[]>([]);
  const [requiresAuthPrompt, setRequiresAuthPrompt] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const discussionTilt = usePointerTilt3D<HTMLElement>(true);

  const discussions = useMemo(
    () => useCases.filterDiscussions(posts, category, globalSearch),
    [useCases, posts, category, globalSearch],
  );

  const handleCreateDiscussion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPublishing) return;
    setIsPublishing(true);
    try {
      const res = await publishForumPost({ kind: 'discussion', title, body, tagsRaw });
      if (!res.ok) {
        setErrors(res.errors);
        setRequiresAuthPrompt(Boolean(res.requiresAuth));
        return;
      }
      setErrors([]);
      setRequiresAuthPrompt(false);
      setTitle('');
      setBody('');
      setComposerOpen(false);
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<MessagesSquare className="w-5 h-5" aria-hidden="true" />}
        title={isRtl ? 'النقاشات الهندسية والمقترحات المعمارية' : 'Engineering Discussions & RFCs'}
        description={
          isRtl
            ? 'مساحة للحوارات المعمقة حول اختيارات التقنية وهيكلة الأنظمة وتجارب الفرق.'
            : 'Structured technical debates on architecture trade-offs and system design.'
        }
        actions={
          <Button
            variant="primary"
            size="md"
            className="ydc-cta-gradient"
            onClick={() => setComposerOpen((prev) => !prev)}
          >
            <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
            <span>{isRtl ? 'فتح نقاش جديد' : 'Start Discussion'}</span>
          </Button>
        }
      />

      {composerOpen ? (
        <Card>
          <form onSubmit={handleCreateDiscussion} className="space-y-4">
            <Input
              id="discussion-title"
              label={isRtl ? 'موضوع النقاش' : 'Discussion Topic'}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.length > 0) {
                  setErrors([]);
                  setRequiresAuthPrompt(false);
                }
              }}
              placeholder={
                isRtl ? 'مثال: معايير فصل قواعد الأعمال في تطبيقات React' : 'e.g., Decoupling business rules in React apps'
              }
            />
            <Textarea
              id="discussion-body"
              label={isRtl ? 'الطرح الهندسي والخيارات المقترحة' : 'Context & Trade-offs'}
              rows={4}
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                if (errors.length > 0) {
                  setErrors([]);
                  setRequiresAuthPrompt(false);
                }
              }}
            />
            <Input
              id="discussion-tags"
              label={isRtl ? 'الوسوم' : 'Tags'}
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
            />
            <ErrorAlert
              errors={errors}
              onDismiss={() => {
                setErrors([]);
                setRequiresAuthPrompt(false);
              }}
            />
            {requiresAuthPrompt && onNavigatePath ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ydc-border-strong)] bg-[var(--ydc-accent-soft)] px-4 py-2.5">
                <span className="text-xs font-medium text-[var(--ydc-text)]">
                  {isRtl
                    ? 'مسودة النقاش محفوظة ولن تضيع عند تسجيل الدخول.'
                    : 'Your discussion draft is preserved while you sign in.'}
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
            <div className="flex items-center justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setComposerOpen(false)}>
                {isRtl ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button type="submit" variant="primary" size="sm" className="ydc-cta-gradient" disabled={isPublishing}>
                {isPublishing
                  ? isRtl
                    ? 'جارٍ النشر...'
                    : 'Publishing...'
                  : isRtl
                    ? 'نشر النقاش'
                    : 'Publish Discussion'}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <SegmentedTabs
        ariaLabel={isRtl ? 'تصنيف النقاشات' : 'Discussion topics'}
        value={category}
        onChange={setCategory}
        options={[
          { id: 'all', label: isRtl ? 'جميع النقاشات' : 'All Topics' },
          { id: 'System Architecture', label: isRtl ? 'معمارية الأنظمة' : 'System Architecture' },
          { id: 'Design Systems', label: isRtl ? 'تصميم الأنظمة' : 'Design Systems' },
        ]}
      />

      {forumLoading && discussions.length === 0 ? (
        <div className="space-y-4">
          <SkeletonBlock lines={3} />
          <SkeletonBlock lines={3} />
        </div>
      ) : discussions.length === 0 ? (
        <EmptyState
          title={isRtl ? 'لا توجد نقاشات مطابقة' : 'No matching discussions'}
          description={
            isRtl
              ? 'غيّر الفلتر الحالي أو افتح نقاشًا جديدًا للمجتمع.'
              : 'Change your topic filter or start a new discussion thread.'
          }
          actionLabel={isRtl ? 'عرض الكل' : 'Show all'}
          onAction={() => setCategory('all')}
        />
      ) : (
        <div className="space-y-4">
          <div className="space-y-4">
            {discussions.map((thread) => {
              const author = membersById.get(thread.authorId);
              const authorName = author
                ? isRtl
                  ? author.nameAr
                  : author.nameEn
                : isRtl
                  ? 'عضو المجتمع'
                  : 'Community Member';
              const replies = thread.commentsCount + (extraCommentsCountByPost.get(thread.id) ?? 0);
              const isSaved = bookmarkedIds.has(thread.id);
              return (
                <article
                  key={thread.id}
                  className="ydc-code-card ydc-3d-card rounded-2xl p-4 sm:p-5 lg:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4 group"
                  {...discussionTilt}
                >
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ydc-text-muted)]">
                      <span className="font-medium text-[var(--ydc-accent-text)]">
                        {thread.discussionStanceAr ?? (isRtl ? 'نقاش مفتوح' : 'Open RFC')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{isRtl ? thread.categoryAr : thread.categoryEn}</span>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => author && inspectMemberProfile(author.id, onNavigate)}
                        className="inline-flex items-center gap-1.5 hover:underline text-[var(--ydc-text)] font-medium cursor-pointer"
                      >
                        <AuthorAvatar name={authorName} size="sm" />
                        <span>{authorName}</span>
                      </button>
                      <span aria-hidden="true">·</span>
                      <span>{isRtl ? thread.createdAtLabelAr : thread.createdAtLabelEn}</span>
                    </div>

                    <h3 className="text-[1.0625rem] sm:text-lg font-extrabold tracking-tight text-[var(--ydc-text)] group-hover:text-[var(--ydc-accent-text)] transition-colors duration-200 leading-snug">
                      {stripCodeFromMarkdown(thread.title)}
                    </h3>
                    <SafeMarkdown content={thread.excerpt} stripCode className="text-sm" />
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--ydc-border)]">
                    <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs text-[var(--ydc-text-secondary)] tabular-nums-data">
                      <MessagesSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--ydc-text-muted)]" aria-hidden="true" />
                      <span>{isRtl ? `${replies} ردود` : `${replies} replies`}</span>
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => toggleBookmark(thread.id)}
                        aria-pressed={isSaved}
                        aria-label={isSaved ? (isRtl ? 'إزالة الحفظ' : 'Remove bookmark') : isRtl ? 'حفظ النقاش' : 'Save discussion'}
                        className={`min-h-[42px] sm:min-h-[38px] px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 border transition-[background-color,border-color,color] duration-200 cursor-pointer ${
                          isSaved
                            ? 'bg-[var(--ydc-accent-soft)] border-[var(--ydc-border-strong)] text-[var(--ydc-accent-text)]'
                            : 'bg-[var(--ydc-surface)] border-[var(--ydc-border)] text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)]'
                        }`}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
                        <span>{isSaved ? (isRtl ? 'محفوظ' : 'Saved') : isRtl ? 'حفظ' : 'Save'}</span>
                      </button>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setActiveThreadPostId(thread.id)}
                      >
                        {isRtl ? 'قراءة النقاش' : 'Open Thread'}
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {hasMorePosts ? (
            <div className="flex justify-center pt-1">
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={forumLoadingMore}
                onClick={() => void loadMorePosts()}
              >
                {forumLoadingMore
                  ? isRtl
                    ? 'جارٍ التحميل...'
                    : 'Loading...'
                  : isRtl
                    ? 'تحميل المزيد'
                    : 'Load More'}
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
