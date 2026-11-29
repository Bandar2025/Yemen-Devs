import React, { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import { Button, DemoNoticeBanner, Textarea } from '../../03-design-system';

export const ThreadDrawer: React.FC = () => {
  const {
    isRtl,
    posts,
    activeThreadPostId,
    setActiveThreadPostId,
    getCommentsForPost,
    submitLocalComment,
  } = useCommunityState();

  const [commentBody, setCommentBody] = useState('');
  const [errors, setErrors] = useState<readonly string[]>([]);

  if (!activeThreadPostId) return null;

  const post = posts.find((p) => p.id === activeThreadPostId);
  if (!post) return null;

  const comments = getCommentsForPost(post.id);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitLocalComment(post.id, commentBody);
    if (!res.ok) {
      setErrors(res.errors);
      return;
    }
    setErrors([]);
    setCommentBody('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={isRtl ? 'التعليقات والنقاش' : 'Thread Comments'}
      onClick={() => setActiveThreadPostId(null)}
    >
      <div
        className="w-full max-w-lg h-full bg-[var(--ydc-surface)] border-s border-[var(--ydc-border)] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--ydc-border)]">
          <div className="min-w-0">
            <p className="text-xs text-[var(--ydc-text-muted)]">
              {isRtl ? 'معاينة النقاش المحلي' : 'Local Thread Preview'}
            </p>
            <h2 className="text-sm font-semibold text-[var(--ydc-text)] truncate">{post.title}</h2>
          </div>
          <button
            type="button"
            onClick={() => setActiveThreadPostId(null)}
            aria-label={isRtl ? 'إغلاق' : 'Close'}
            className="min-h-[40px] min-w-[40px] rounded-lg inline-flex items-center justify-center text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <DemoNoticeBanner
            title={isRtl ? 'تنبيه المرحلة الأولى' : 'Phase 1 Notice'}
            message={
              isRtl
                ? 'التعليقات المضافة هنا تظهر في جلستك الحالية فقط (Demo) ولا تُرسل إلى خادم.'
                : 'Comments added here remain in your local browser session (Demo) and are not sent to a server.'
            }
          />

          <div className="rounded-lg bg-[var(--ydc-bg)] border border-[var(--ydc-border)] p-4">
            <p className="text-sm text-[var(--ydc-text-secondary)] leading-relaxed">{post.body}</p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-[var(--ydc-text-muted)]">
              {isRtl ? `التعليقات (${comments.length})` : `Comments (${comments.length})`}
            </h3>

            {comments.length === 0 ? (
              <p className="text-sm text-[var(--ydc-text-muted)] py-4">
                {isRtl
                  ? 'لا توجد تعليقات تجريبية بعد. أضف أول تعليق للمعاينة.'
                  : 'No comments yet. Add a local preview comment below.'}
              </p>
            ) : (
              comments.map((comment) => (
                <div
                  key={comment.id}
                  className="rounded-lg border border-[var(--ydc-border)] bg-[var(--ydc-surface)] p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--ydc-text)]">
                      {comment.authorName}
                    </span>
                    <span className="text-[var(--ydc-text-muted)]">{comment.createdAtLabel}</span>
                  </div>
                  <p className="text-xs text-[var(--ydc-text-muted)]">{comment.authorRole}</p>
                  <p className="text-sm text-[var(--ydc-text-secondary)] leading-relaxed pt-1">
                    {comment.body}
                  </p>
                  {comment.isAcceptedAnswer ? (
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ydc-success-text)] pt-1">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isRtl ? 'إجابة مقترحة ومجربة' : 'Verified solution'}</span>
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-[var(--ydc-border)] bg-[var(--ydc-surface)] space-y-2.5"
        >
          <Textarea
            rows={2}
            value={commentBody}
            onChange={(e) => setCommentBody(e.target.value)}
            placeholder={
              isRtl
                ? 'اكتب تعليقًا للمعاينة المحلية في الجلسة...'
                : 'Write a local session preview comment...'
            }
            aria-label={isRtl ? 'نص التعليق' : 'Comment text'}
          />
          {errors.length > 0 ? (
            <p role="alert" className="text-xs text-[var(--ydc-error-text)]">
              {errors[0]}
            </p>
          ) : null}
          <div className="flex items-center justify-end">
            <Button type="submit" variant="primary" size="sm">
              {isRtl ? 'إضافة تعليق تجريبي (محلي)' : 'Add Local Demo Comment'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
