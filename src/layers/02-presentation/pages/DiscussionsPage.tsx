import React, { useMemo, useState } from 'react';
import { MessageSquarePlus, MessagesSquare } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import {
  AuthorAvatar,
  Button,
  Card,
  DemoNoticeBanner,
  EmptyState,
  ErrorAlert,
  Input,
  SegmentedTabs,
  Textarea,
} from '../../03-design-system';
import type { RouteId } from '../../08-domain';

export const DiscussionsPage: React.FC<{ readonly onNavigate: (id: RouteId) => void }> = ({
  onNavigate,
}) => {
  const {
    isRtl,
    useCases,
    posts,
    membersById,
    globalSearch,
    setActiveThreadPostId,
    extraCommentsCountByPost,
    submitLocalPost,
    inspectMemberProfile,
  } = useCommunityState();

  const [category, setCategory] = useState('all');
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagsRaw, setTagsRaw] = useState('Architecture, RFC');
  const [errors, setErrors] = useState<readonly string[]>([]);

  const discussions = useMemo(
    () => useCases.filterDiscussions(posts, category, globalSearch),
    [useCases, posts, category, globalSearch],
  );

  const handleCreateDiscussion = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitLocalPost({ kind: 'discussion', title, body, tagsRaw });
    if (!res.ok) {
      setErrors(res.errors);
      return;
    }
    setErrors([]);
    setTitle('');
    setBody('');
    setComposerOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] leading-snug">
            {isRtl ? 'النقاشات الهندسية والمقترحات المعمارية' : 'Engineering Discussions & RFCs'}
          </h2>
          <p className="text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
            {isRtl
              ? 'مساحة للحوارات المعمقة حول اختيارات التقنية وهيكلة الأنظمة وتجارب الفرق.'
              : 'Structured technical debates on architecture trade-offs and system design.'}
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => setComposerOpen((prev) => !prev)}
        >
          <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
          <span>{isRtl ? 'فتح نقاش جديد (محلي)' : 'Start Local Discussion'}</span>
        </Button>
      </div>

      <DemoNoticeBanner
        title={isRtl ? 'حالة النقاشات' : 'Discussions Preview'}
        message={
          isRtl
            ? 'المقترحات والردود المضافة في هذه المرحلة تُعرض محليًا داخل جلستك فقط.'
            : 'Threads and replies added in Phase 1 remain local to your browser session.'
        }
      />

      {composerOpen ? (
        <Card>
          <form onSubmit={handleCreateDiscussion} className="space-y-4">
            <Input
              id="discussion-title"
              label={isRtl ? 'موضوع النقاش' : 'Discussion Topic'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isRtl ? 'مثال: معايير فصل قواعد الأعمال في تطبيقات React' : 'e.g., Decoupling business rules in React apps'
              }
            />
            <Textarea
              id="discussion-body"
              label={isRtl ? 'الطرح الهندسي والخيارات المقترحة' : 'Context & Trade-offs'}
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
            <Input
              id="discussion-tags"
              label={isRtl ? 'الوسوم' : 'Tags'}
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
            />
            <ErrorAlert errors={errors} />
            <div className="flex items-center justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setComposerOpen(false)}>
                {isRtl ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button type="submit" variant="primary" size="sm">
                {isRtl ? 'إضافة للمعاينة' : 'Add Preview Thread'}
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

      {discussions.length === 0 ? (
        <EmptyState
          title={isRtl ? 'لا توجد نقاشات مطابقة' : 'No matching discussions'}
          description={
            isRtl
              ? 'غيّر الفلتر الحالي أو افتح نقاشًا جديدًا للمعاينة.'
              : 'Change your topic filter or start a preview thread.'
          }
          actionLabel={isRtl ? 'عرض الكل' : 'Show all'}
          onAction={() => setCategory('all')}
        />
      ) : (
        <div className="divide-y divide-[var(--ydc-border)] rounded-2xl ydc-card-surface overflow-hidden">
          {discussions.map((thread) => {
            const author = membersById.get(thread.authorId);
            const authorName = author ? (isRtl ? author.nameAr : author.nameEn) : 'Demo';
            const replies = thread.commentsCount + (extraCommentsCountByPost.get(thread.id) ?? 0);
            return (
              <article
                key={thread.id}
                className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--ydc-surface-hover)] transition-colors"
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

                  <h3 className="text-base font-semibold text-[var(--ydc-text)]">{thread.title}</h3>
                  <p className="text-sm text-[var(--ydc-text-secondary)] leading-relaxed">{thread.excerpt}</p>
                  <p className="text-xs text-[var(--ydc-text-muted)] font-mono-tabular break-words">
                    {thread.tags.map((t) => `#${t}`).join(' · ')}
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <div className="inline-flex items-center gap-1.5 text-xs text-[var(--ydc-text-secondary)] tabular-nums-data">
                    <MessagesSquare className="w-4 h-4 text-[var(--ydc-text-muted)]" aria-hidden="true" />
                    <span>{isRtl ? `${replies} ردود` : `${replies} replies`}</span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setActiveThreadPostId(thread.id)}
                  >
                    {isRtl ? 'قراءة النقاش' : 'Open Thread'}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
