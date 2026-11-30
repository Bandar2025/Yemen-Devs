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
  SegmentedTabs,
  Textarea,
} from '../../03-design-system';
import type { QuestionStatus, RouteId } from '../../08-domain';

export const QuestionsPage: React.FC<{ readonly onNavigate: (id: RouteId) => void }> = ({
  onNavigate,
}) => {
  const {
    isRtl,
    useCases,
    posts,
    membersById,
    globalSearch,
    setActiveThreadPostId,
    getCommentsForPost,
    submitLocalPost,
    inspectMemberProfile,
  } = useCommunityState();

  const [statusFilter, setStatusFilter] = useState<QuestionStatus | 'all'>('all');
  const [askOpen, setAskOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [environmentStack, setEnvironmentStack] = useState('');
  const [body, setBody] = useState('');
  const [tagsRaw, setTagsRaw] = useState('TypeScript, PostgreSQL');
  const [errors, setErrors] = useState<readonly string[]>([]);

  const questions = useMemo(
    () => useCases.filterQuestions(posts, statusFilter, globalSearch),
    [useCases, posts, statusFilter, globalSearch],
  );

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitLocalPost({
      kind: 'question',
      title,
      body,
      tagsRaw,
      environmentStack,
    });
    if (!res.ok) {
      setErrors(res.errors);
      return;
    }
    setErrors([]);
    setTitle('');
    setEnvironmentStack('');
    setBody('');
    setAskOpen(false);
  };

  const renderStatusLabel = (status?: QuestionStatus) => {
    if (status === 'solved') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ydc-success-text)]">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isRtl ? 'تم الحل' : 'Solved'}</span>
        </span>
      );
    }
    if (status === 'needs-info') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ydc-warning-text)]">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isRtl ? 'تحتاج توضيح' : 'Needs Info'}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ydc-accent-text)]">
        <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{isRtl ? 'بانتظار حل' : 'Open'}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--ydc-text)] leading-snug">
            {isRtl ? 'الأسئلة والمشكلات البرمجية' : 'Engineering Q&A & Troubleshooting'}
          </h2>
          <p className="text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
            {isRtl
              ? 'تتبع المشكلات التقنية مع بيئة التشغيل والحلول المجربة من أعضاء المجتمع.'
              : 'Technical questions paired with runtime environments and verified answers.'}
          </p>
        </div>

        <Button variant="primary" size="md" onClick={() => setAskOpen((p) => !p)}>
          <PlusCircle className="w-4 h-4" aria-hidden="true" />
          <span>{isRtl ? 'طرح سؤال جديد (معاينة محلية)' : 'Ask Question (Local Preview)'}</span>
        </Button>
      </div>

      {askOpen ? (
        <Card>
          <form onSubmit={handleAsk} className="space-y-4">
            <Input
              id="qa-title"
              label={isRtl ? 'عنوان المشكلة' : 'Problem Summary'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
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
              onChange={(e) => setBody(e.target.value)}
            />
            <Input
              id="qa-tags"
              label={isRtl ? 'الوسوم' : 'Tags'}
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
            />
            <ErrorAlert errors={errors} />
            <div className="flex items-center justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setAskOpen(false)}>
                {isRtl ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button type="submit" variant="primary" size="sm">
                {isRtl ? 'إضافة للمعاينة' : 'Add Preview Question'}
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

      {questions.length === 0 ? (
        <EmptyState
          title={isRtl ? 'لا توجد أسئلة مطابقة لهذا التصنيف' : 'No matching questions'}
          description={
            isRtl
              ? 'جرّب تحديد "الكل" أو طرح سؤال جديد في وضع المعاينة.'
              : 'Reset the status filter or create a local preview question.'
          }
          actionLabel={isRtl ? 'عرض كل الأسئلة' : 'Show all questions'}
          onAction={() => setStatusFilter('all')}
        />
      ) : (
        <div className="space-y-4">
          {questions.map((q) => {
            const author = membersById.get(q.authorId);
            const authorName = author ? (isRtl ? author.nameAr : author.nameEn) : 'Demo';
            const comments = getCommentsForPost(q.id);
            const accepted = comments.find((c) => c.isAcceptedAnswer);

            return (
              <Card key={q.id} as="article" interactive className="min-w-0 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {renderStatusLabel(q.questionStatus)}
                  {q.environmentStack ? (
                    <span className="text-xs font-mono-tabular text-[var(--ydc-text-muted)] break-words">
                      {q.environmentStack}
                    </span>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-base sm:text-[17px] font-bold text-[var(--ydc-text)] leading-snug">{q.title}</h3>
                  <p className="text-sm text-[var(--ydc-text-secondary)] leading-[1.7]">{q.excerpt}</p>
                </div>

                {accepted ? (
                  <div className="rounded-xl bg-[var(--ydc-success-bg)] px-4 py-3 text-xs text-[var(--ydc-success-text)] leading-relaxed">
                    <span className="font-semibold">
                      {isRtl ? 'ملخص الحل المعتمد: ' : 'Accepted solution: '}
                    </span>
                    <span>{accepted.body}</span>
                  </div>
                ) : null}

                <div className="pt-4 border-t border-[var(--ydc-border)] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[var(--ydc-text-muted)] flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => author && inspectMemberProfile(author.id, onNavigate)}
                      className="inline-flex items-center gap-1.5 text-[var(--ydc-text)] font-medium hover:underline cursor-pointer"
                    >
                      <AuthorAvatar name={authorName} size="sm" />
                      <span>{authorName}</span>
                    </button>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums-data">
                      {isRtl ? `${comments.length} إجابات` : `${comments.length} answers`}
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
        </div>
      )}
    </div>
  );
};
