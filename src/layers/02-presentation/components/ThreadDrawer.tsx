import React, { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  AuthorAvatar,
  Button,
  ErrorAlert,
  SkeletonBlock,
  Textarea,
} from '../../03-design-system';
import { useCommunityState, useNotifications } from '../../04-ui-state';
import { SafeMarkdown } from './SafeMarkdown';

interface ThreadDrawerProps {
  readonly onNavigatePath?: (path: string) => void;
}

export const ThreadDrawer: React.FC<ThreadDrawerProps> = ({ onNavigatePath }) => {
  const {
    isRtl,
    posts,
    members,
    activeThreadPostId,
    setActiveThreadPostId,
    getCommentsForPost,
    commentsLoadingPostId,
    ensurePostCommentsLoaded,
    submitForumComment,
  } = useCommunityState();
  const { recordCommentActivity } = useNotifications();

  const [commentBody, setCommentBody] = useState('');
  const [errors, setErrors] = useState<readonly string[]>([]);
  const [requiresAuthPrompt, setRequiresAuthPrompt] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!activeThreadPostId) return;
    void ensurePostCommentsLoaded(activeThreadPostId);
    setErrors([]);
    setRequiresAuthPrompt(false);
  }, [activeThreadPostId, ensurePostCommentsLoaded]);

  useEffect(() => {
    if (!activeThreadPostId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveThreadPostId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeThreadPostId, setActiveThreadPostId]);

  if (!activeThreadPostId) return null;

  const post = posts.find((p) => p.id === activeThreadPostId);
  if (!post) return null;

  const comments = getCommentsForPost(post.id);
  const isLoadingComments = commentsLoadingPostId === post.id;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await submitForumComment(post.id, commentBody);
      if (!res.ok) {
        setErrors(res.errors);
        setRequiresAuthPrompt(Boolean(res.requiresAuth));
        return;
      }
      void recordCommentActivity({ post, commentBody, members });
      setErrors([]);
      setRequiresAuthPrompt(false);
      setCommentBody('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--ydc-overlay)] backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={isRtl ? 'التعليقات والنقاش' : 'Thread Comments'}
      onClick={() => setActiveThreadPostId(null)}
    >
      <div
        className="w-full sm:max-w-lg h-full ydc-elevated-surface border-s border-[var(--ydc-border)] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[var(--ydc-border)]">
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-medium text-[var(--ydc-accent-text)]">
              {isRtl ? 'سلسلة النقاش والردود' : 'Discussion Thread'}
            </p>
            <h2 className="text-base font-bold text-[var(--ydc-text)] truncate leading-snug">
              {post.title}
            </h2>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setActiveThreadPostId(null)}
            aria-label={isRtl ? 'إغلاق' : 'Close'}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          <div className="rounded-xl bg-[var(--ydc-bg)] border border-[var(--ydc-border)] p-4">
            <SafeMarkdown content={post.body} />
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-[var(--ydc-text-muted)] tabular-nums-data">
              {isRtl ? `التعليقات (${comments.length})` : `Comments (${comments.length})`}
            </h3>

            {isLoadingComments && comments.length === 0 ? (
              <SkeletonBlock lines={3} />
            ) : comments.length === 0 ? (
              <p className="text-sm text-[var(--ydc-text-muted)] py-4">
                {isRtl
                  ? 'لا توجد تعليقات بعد. كن أول من يشارك برأيه.'
                  : 'No comments yet. Be the first to share your thoughts.'}
              </p>
            ) : (
              comments.map((comment) => (
                <div
                  key={comment.id}
                  className="rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface)] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AuthorAvatar name={comment.authorName} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--ydc-text)] truncate">
                          {comment.authorName}
                        </p>
                        <p className="text-[11px] text-[var(--ydc-text-muted)] truncate">
                          {comment.authorRole}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] text-[var(--ydc-text-muted)] shrink-0">
                      {comment.createdAtLabel}
                    </span>
                  </div>

                  <SafeMarkdown content={comment.body} />

                  {comment.isAcceptedAnswer ? (
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ydc-success-text)]">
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
          className="p-4 sm:p-6 border-t border-[var(--ydc-border)] bg-[var(--ydc-surface)] space-y-3"
        >
          <Textarea
            rows={2}
            value={commentBody}
            onChange={(e) => {
              setCommentBody(e.target.value);
              if (errors.length > 0) {
                setErrors([]);
                setRequiresAuthPrompt(false);
              }
            }}
            placeholder={
              isRtl
                ? 'اكتب ردّك أو مشاركتك في النقاش (يدعم Markdown)...'
                : 'Write your reply to this thread (Markdown supported)...'
            }
            aria-label={isRtl ? 'نص التعليق' : 'Comment text'}
          />
          <ErrorAlert
            errors={errors}
            onDismiss={() => {
              setErrors([]);
              setRequiresAuthPrompt(false);
            }}
          />
          {requiresAuthPrompt && onNavigatePath ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ydc-border-strong)] bg-[var(--ydc-accent-soft)] px-3.5 py-2">
              <span className="text-xs font-medium text-[var(--ydc-text)]">
                {isRtl ? 'تم الاحتفاظ بنص ردّك.' : 'Your comment text is preserved.'}
              </span>
              <Button
                type="button"
                variant="primary"
                size="sm"
                className="ydc-cta-gradient"
                onClick={() => {
                  setActiveThreadPostId(null);
                  onNavigatePath('/login');
                }}
              >
                {isRtl ? 'تسجيل الدخول' : 'Sign In'}
              </Button>
            </div>
          ) : null}
          <div className="flex items-center justify-end">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="ydc-cta-gradient"
              disabled={submitting}
            >
              {submitting
                ? isRtl
                  ? 'جارٍ الإرسال...'
                  : 'Posting...'
                : isRtl
                  ? 'إضافة تعليق'
                  : 'Post Comment'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
