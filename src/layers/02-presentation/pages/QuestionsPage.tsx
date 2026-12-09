import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, HelpCircle, PlusCircle } from 'lucide-react';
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
  StatusLabel,
  Textarea,
} from '../../03-design-system';
import type { QuestionStatus, RouteId } from '../../08-domain';
import { SafeMarkdown } from '../components/SafeMarkdown';

interface QuestionsPageProps {
  readonly onNavigate: (id: RouteId) => void;
  readonly onNavigatePath?: (path: string) => void;
}

export const QuestionsPage: React.FC<QuestionsPageProps> = ({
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
    getCommentsForPost,
    extraCommentsCountByPost,
    publishForumPost,
    forumLoading,
    forumLoadingMore,
    hasMorePosts,
    loadMorePosts,
    inspectMemberProfile,
  } = useCommunityState();

  const [statusFilter, setStatusFilter] = useState<QuestionStatus | 'all'>('all');
  const [askOpen, setAskOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [environmentStack, setEnvironmentStack] = useState('');
  const [body, setBody] = useState('');
  const [tagsRaw, setTagsRaw] = useState('TypeScript, PostgreSQL');
  const [errors, setErrors] = useState<readonly string[]>([]);
  const [requiresAuthPrompt, setRequiresAuthPrompt] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  const questions = useMemo(
    () => useCases.filterQuestions(posts, statusFilter, globalSearch),
    [useCases, posts, statusFilter, globalSearch],
  );

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPublishing) return;
    setIsPublishing(true);
    try {
      const res = await publishForumPost({
        kind: 'question',
        title,
        body,
        tagsRaw,
        environmentStack,
      });
      if (!res.ok) {
        setErrors(res.errors);
        setRequiresAuthPrompt(Boolean(res.requiresAuth));
        return;
      }
      setErrors([]);
      setRequiresAuthPrompt(false);
      setTitle('');
      setEnvironmentStack('');
      setBody('');
      setAskOpen(false);
    } finally {
      setIsPublishing(false);
    }
  };

  const renderStatusLabel = (status?: QuestionStatus) => {
    if (status === 'solved') {
      return (
        <StatusLabel
          tone="success"
          icon={<CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
        >
          {isRtl ? 'تم الحل' : 'Solved'}
        </StatusLabel>
      );
    }
    if (status === 'needs-info') {
      return (
        <StatusLabel
          tone="warning"
          icon={<Clock className="w-3.5 h-3.5" aria-hidden="true" />}
        >
          {isRtl ? 'تحتاج توضيح' : 'Needs Info'}
        </StatusLabel>
      );
    }
    return (
      <StatusLabel
        tone="accent"
        icon={<HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />}
      >
        {isRtl ? 'بانتظار حل' : 'Open'}
      </StatusLabel>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<HelpCircle className="w-5 h-5" aria-hidden="true" />}
        title={isRtl ? 'الأسئلة والمشكلات البرمجية' : 'Engineering Q&A & Troubleshooting'}
        description={
          isRtl
            ? 'تتبع المشكلات التقنية مع بيئة التشغيل والحلول المجربة من أعضاء المجتمع.'
            : 'Technical questions paired with runtime environments and verified answers.'
        }
        actions={
          <Button variant="primary" size="md" className="ydc-cta-gradient" onClick={() => setAskOpen((p) => !p)}>
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>{isRtl ? 'طرح سؤال جديد' : 'Ask Question'}</span>
          </Button>
        }
      />

      {askOpen ? (
        <Card>
          <form onSubmit={handleAsk} className="space-y-4">
            <Input
              id="qa-title"
              label={isRtl ? 'عنوان المشكلة' : 'Problem Summary'}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.length > 0) {
                  setErrors([]);
                  setRequiresAuthPrompt(false);
                }
              }}
              placeholder={
                isRtl
                  ? 'مثال: خطأ CORS عند ربط Vite مع خادم Express محلي'
                  : 'e.g., Proxy configuration for Vite + Express API'
              }
            />
            <Input
              id="qa-stack"
              label={isRtl ? 'بيئة التشغيل والإصدارات' : 'Environment & Stack'}
              value={environmentStack}
              onChange={(e) => setEnvironmentStack(e.target.value)}
              placeholder="Node 22 · Vite 8 · PostgreSQL 16"
            />
            <Textarea
              id="qa-body"
              label={isRtl ? 'تفاصيل المشكلة وما جربته' : 'Reproduction & What You Tried'}
              rows={3}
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
              id="qa-tags"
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
                    ? 'تفاصيل سؤالك محفوظة ولن تضيع عند تسجيل الدخول.'
                    : 'Your question details are preserved while you sign in.'}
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
              <Button type="button" variant="ghost" size="sm" onClick={() => setAskOpen(false)}>
                {isRtl ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button type="submit" variant="primary" size="sm" className="ydc-cta-gradient" disabled={isPublishing}>
                {isPublishing
                  ? isRtl
                    ? 'جارٍ النشر...'
                    : 'Publishing...'
                  : isRtl
                    ? 'نشر السؤال'
                    : 'Publish Question'}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <SegmentedTabs<QuestionStatus | 'all'>
        ariaLabel={isRtl ? 'تصفية حسب حالة السؤال' : 'Question status filter'}
        value={statusFilter}
        onChange={setStatusFilter}
        options={[
          { id: 'all', label: isRtl ? 'الكل' : 'All' },
          { id: 'open', label: isRtl ? 'بانتظار حل' : 'Open' },
          { id: 'solved', label: isRtl ? 'تم الحل' : 'Solved' },
          { id: 'needs-info', label: isRtl ? 'تحتاج توضيح' : 'Needs Info' },
        ]}
      />

      {forumLoading && questions.length === 0 ? (
        <div className="space-y-4">
          <SkeletonBlock lines={3} />
          <SkeletonBlock lines={3} />
        </div>
      ) : questions.length === 0 ? (
        <EmptyState
          title={isRtl ? 'لا توجد أسئلة مطابقة لهذا التصنيف' : 'No matching questions'}
          description={
            isRtl
              ? 'جرّب تحديد "الكل" أو طرح سؤال جديد للمجتمع.'
              : 'Reset the status filter or ask a new community question.'
          }
          actionLabel={isRtl ? 'عرض كل الأسئلة' : 'Show all questions'}
          onAction={() => setStatusFilter('all')}
        />
      ) : (
        <div className="space-y-4">
          {questions.map((q) => {
            const author = membersById.get(q.authorId);
            const authorName = author
              ? isRtl
                ? author.nameAr
                : author.nameEn
              : isRtl
                ? 'عضو المجتمع'
                : 'Community Member';
            const comments = getCommentsForPost(q.id);
            const answersCount = Math.max(
              comments.length,
              q.commentsCount + (extraCommentsCountByPost.get(q.id) ?? 0),
            );
            const accepted = comments.find((c) => c.isAcceptedAnswer);

            return (
              <Card key={q.id} as="article" interactive className="min-w-0 space-y-3 p-4 sm:p-5 lg:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {renderStatusLabel(q.questionStatus)}
                  {q.environmentStack ? (
                    <span className="text-[11px] sm:text-xs font-mono-tabular text-[var(--ydc-text-muted)] break-words">
                      {q.environmentStack}
                    </span>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-base sm:text-[17px] font-bold text-[var(--ydc-text)] leading-snug">{q.title}</h3>
                  <SafeMarkdown content={q.excerpt} className="text-sm" />
                </div>

                {accepted ? (
                  <div className="rounded-xl bg-[var(--ydc-success-bg)] px-3.5 py-2.5 text-xs text-[var(--ydc-success-text)] leading-relaxed">
                    <span className="font-semibold">
                      {isRtl ? 'ملخص الحل المعتمد: ' : 'Accepted solution: '}
                    </span>
                    <span>{accepted.body}</span>
                  </div>
                ) : null}

                <div className="pt-3.5 border-t border-[var(--ydc-border)] flex flex-wrap items-center justify-between gap-2.5">
                  <div className="text-[11px] sm:text-xs text-[var(--ydc-text-muted)] flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => author && inspectMemberProfile(author.id, onNavigate)}
                      className="inline-flex items-center gap-1.5 text-[var(--ydc-text)] font-medium hover:underline cursor-pointer truncate max-w-[150px] sm:max-w-none"
                    >
                      <AuthorAvatar name={authorName} size="sm" />
                      <span className="truncate">{authorName}</span>
                    </button>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums-data whitespace-nowrap">
                      {isRtl ? `${answersCount} إجابات` : `${answersCount} answers`}
                    </span>
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setActiveThreadPostId(q.id)}
                  >
                    {isRtl ? 'عرض التفاصيل والردود' : 'View Answers'}
                  </Button>
                </div>
              </Card>
            );
          })}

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
