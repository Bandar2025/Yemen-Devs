import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Heart,
  Link2,
  MessageSquare,
  Send,
  Share2,
} from 'lucide-react';
import {
  AuthorAvatar,
  Button,
  Card,
  ErrorAlert,
  SkeletonBlock,
  Textarea,
  usePointerTilt3D,
} from '../../03-design-system';
import { useCommunityState, useNotifications } from '../../04-ui-state';
import { extractCleanSummary, stripCodeFromMarkdown, type CommunityPost, type RouteId } from '../../08-domain';
import { SafeMarkdown } from '../components/SafeMarkdown';
import { useDocumentSeo } from '../hooks/useDocumentSeo';

interface PostDetailPageProps {
  readonly postId: string;
  readonly onNavigate: (id: RouteId) => void;
  readonly onNavigatePath: (path: string) => void;
}

export const PostDetailPage: React.FC<PostDetailPageProps> = ({
  postId,
  onNavigate,
  onNavigatePath,
}) => {
  const {
    isRtl,
    posts,
    members,
    membersById,
    likedPostIds,
    bookmarkedIds,
    toggleLikePost,
    toggleBookmark,
    getCommentsForPost,
    commentsLoadingPostId,
    ensurePostCommentsLoaded,
    submitForumComment,
    extraCommentsCountByPost,
    loadPostById,
    inspectMemberProfile,
    notifyToast,
  } = useCommunityState();
  const { recordCommentActivity } = useNotifications();
  const cardTilt = usePointerTilt3D<HTMLElement>(true, 4);

  const [fetchedPost, setFetchedPost] = useState<CommunityPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [commentBody, setCommentBody] = useState('');
  const [commentErrors, setCommentErrors] = useState<readonly string[]>([]);
  const [requiresAuthPrompt, setRequiresAuthPrompt] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const livePost = posts.find((p) => p.id === postId) ?? fetchedPost;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFetchedPost(null);

    void Promise.all([
      loadPostById(postId).then((res) => {
        if (active) setFetchedPost(res);
      }),
      ensurePostCommentsLoaded(postId),
    ]).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [postId, loadPostById, ensurePostCommentsLoaded]);

  const cleanTitle = livePost ? stripCodeFromMarkdown(livePost.title) : '';
  const cleanDescription = livePost
    ? extractCleanSummary(livePost.excerpt || livePost.body, 160)
    : isRtl
      ? 'منشور تقني من مجتمع المطورين اليمنيين Yemen Devs.'
      : 'Technical post from Yemen Developers Community.';

  useDocumentSeo({
    title: cleanTitle || (isRtl ? 'تفاصيل المنشور' : 'Post Detail'),
    description: cleanDescription,
    path: `/posts/${encodeURIComponent(postId)}`,
  });

  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  if (loading && !livePost) {
    return (
      <div className="max-w-3xl mx-auto py-4 space-y-4">
        <SkeletonBlock lines={6} />
        <SkeletonBlock lines={4} />
      </div>
    );
  }

  if (!livePost) {
    return (
      <div className="max-w-lg mx-auto py-10">
        <Card className="text-center flex flex-col items-center gap-3.5 p-6">
          <span className="text-3xl font-bold font-mono-tabular text-[var(--ydc-text-muted)]">
            404
          </span>
          <h1 className="text-lg sm:text-xl font-bold text-[var(--ydc-text)]">
            {isRtl ? 'لم يتم العثور على المنشور' : 'Post Not Found'}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ydc-text-muted)] leading-relaxed">
            {isRtl
              ? 'قد يكون المنشور قد أُزيل أو أن الرابط غير صحيح.'
              : 'This post may have been removed or the URL is invalid.'}
          </p>
          <Button variant="secondary" onClick={() => onNavigatePath('/')}>
            <BackArrow className="w-4 h-4" aria-hidden="true" />
            <span>{isRtl ? 'العودة إلى الرئيسية' : 'Back Home'}</span>
          </Button>
        </Card>
      </div>
    );
  }

  const author = membersById.get(livePost.authorId);
  const authorName = author
    ? isRtl
      ? author.nameAr
      : author.nameEn
    : isRtl
      ? 'عضو المجتمع'
      : 'Community Member';
  const authorRole = author
    ? isRtl
      ? author.roleTitleAr
      : author.roleTitleEn
    : isRtl
      ? 'مطور في المجتمع'
      : 'Community Developer';

  const isLiked = likedPostIds.has(livePost.id);
  const isSaved = bookmarkedIds.has(livePost.id);
  const totalLikes = livePost.likesCount + (isLiked ? 1 : 0);
  const comments = getCommentsForPost(livePost.id);
  const totalComments = Math.max(
    comments.length,
    livePost.commentsCount + (extraCommentsCountByPost.get(livePost.id) ?? 0),
  );
  const isLoadingComments = commentsLoadingPostId === livePost.id;

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/posts/${encodeURIComponent(livePost.id)}`
      : `/posts/${encodeURIComponent(livePost.id)}`;

  const handleCopyShareLink = async () => {
    let copied = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      }
    } catch {
      copied = false;
    }
    setCopiedLink(true);
    notifyToast(
      copied ? 'تم نسخ رابط المنشور المباشر' : 'تم تجهيز رابط المنشور للمشاركة',
      copied ? 'Direct post link copied' : 'Post link ready to share',
    );
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: cleanTitle,
          text: cleanDescription,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    await handleCopyShareLink();
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await submitForumComment(livePost.id, commentBody);
      if (!res.ok) {
        setCommentErrors(res.errors);
        setRequiresAuthPrompt(Boolean(res.requiresAuth));
        return;
      }
      void recordCommentActivity({ post: livePost, commentBody, members });
      setCommentErrors([]);
      setRequiresAuthPrompt(false);
      setCommentBody('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onNavigatePath('/')}
        >
          <BackArrow className="w-4 h-4" aria-hidden="true" />
          <span>{isRtl ? 'العودة إلى الموجز' : 'Back to Feed'}</span>
        </Button>

        <span className="text-xs font-medium text-[var(--ydc-text-muted)]">
          {isRtl ? livePost.categoryAr : livePost.categoryEn}
        </span>
      </div>

      <article
        {...cardTilt}
        className="ydc-code-card ydc-3d-card rounded-2xl p-5 sm:p-7 space-y-5"
      >
        <header className="space-y-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => author && inspectMemberProfile(author.id, onNavigate)}
              aria-label={authorName}
              className="shrink-0 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
            >
              <AuthorAvatar name={authorName} avatarUrl={author?.avatarUrl} size="md" accent />
            </button>

            <div className="min-w-0 text-start">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <button
                  type="button"
                  onClick={() => author && inspectMemberProfile(author.id, onNavigate)}
                  className="text-sm font-bold text-[var(--ydc-text)] hover:text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
                >
                  {authorName}
                </button>
                <span aria-hidden="true" className="text-xs text-[var(--ydc-text-muted)]">
                  ·
                </span>
                <span className="text-xs text-[var(--ydc-accent-text)] font-medium">
                  {authorRole}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ydc-text-muted)]">
                <span>{isRtl ? livePost.createdAtLabelAr : livePost.createdAtLabelEn}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums-data">
                  {isRtl ? `${livePost.readMinutes} د قراءة` : `${livePost.readMinutes} min read`}
                </span>
                {livePost.environmentStack ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{stripCodeFromMarkdown(livePost.environmentStack)}</span>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          <h1 className="text-xl sm:text-2xl lg:text-[1.75rem] font-extrabold tracking-tight leading-snug text-[var(--ydc-text)] text-start">
            {cleanTitle}
          </h1>
        </header>

        <div className="text-start">
          <SafeMarkdown content={livePost.body} stripCode />
        </div>

        <footer className="pt-4 border-t border-[var(--ydc-border)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleLikePost(livePost.id)}
              aria-pressed={isLiked}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isLiked
                  ? 'bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)] shadow-[var(--ydc-glow-accent)]'
                  : 'text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)]'
              }`}
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} aria-hidden="true" />
              <span className="tabular-nums-data">{totalLikes}</span>
              <span>{isRtl ? 'إعجاب' : 'Like'}</span>
            </button>

            <span className="min-h-[40px] px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ydc-text-secondary)]">
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span className="tabular-nums-data">{totalComments}</span>
              <span>{isRtl ? 'تعليق' : 'Comments'}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleShare()}
              className="min-h-[40px] px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)] transition-colors cursor-pointer"
            >
              {copiedLink ? (
                <Check className="w-4 h-4 text-[var(--ydc-success-text)]" aria-hidden="true" />
              ) : (
                <Share2 className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {copiedLink ? (isRtl ? 'تم النسخ' : 'Copied') : isRtl ? 'مشاركة' : 'Share'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyShareLink()}
              aria-label={isRtl ? 'نسخ الرابط' : 'Copy link'}
              className="min-h-[40px] px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)] transition-colors cursor-pointer"
            >
              <Link2 className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">{isRtl ? 'نسخ الرابط' : 'Copy link'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleBookmark(livePost.id)}
              aria-pressed={isSaved}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-[var(--ydc-surface-muted)] text-[var(--ydc-text)]'
                  : 'text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)]'
              }`}
            >
              <Bookmark
                className={`w-4 h-4 ${isSaved ? 'fill-current text-[var(--ydc-accent-text)]' : ''}`}
                aria-hidden="true"
              />
              <span>{isSaved ? (isRtl ? 'محفوظ' : 'Saved') : isRtl ? 'حفظ' : 'Save'}</span>
            </button>
          </div>
        </footer>
      </article>

      {/* Comments & Reply Form */}
      <section
        aria-label={isRtl ? 'التعليقات والمناقشة' : 'Comments and discussion'}
        className="ydc-card-surface rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--ydc-text)] tabular-nums-data">
            {isRtl ? `التعليقات (${totalComments})` : `Comments (${totalComments})`}
          </h2>
        </div>

        <form onSubmit={handleSubmitComment} className="space-y-3">
          <Textarea
            rows={3}
            value={commentBody}
            onChange={(e) => {
              setCommentBody(e.target.value);
              if (commentErrors.length > 0) {
                setCommentErrors([]);
                setRequiresAuthPrompt(false);
              }
            }}
            placeholder={
              isRtl
                ? 'أضف رأيك أو خبرتك حول هذا الموضوع...'
                : 'Share your thoughts or engineering notes...'
            }
            aria-label={isRtl ? 'نص التعليق' : 'Comment text'}
          />

          <ErrorAlert
            errors={commentErrors}
            onDismiss={() => {
              setCommentErrors([]);
              setRequiresAuthPrompt(false);
            }}
          />

          {requiresAuthPrompt ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ydc-border-strong)] bg-[var(--ydc-accent-soft)] px-4 py-2.5">
              <span className="text-xs font-medium text-[var(--ydc-text)]">
                {isRtl
                  ? 'تم الاحتفاظ بنص تعليقك حتى تسجّل الدخول.'
                  : 'Your comment draft is preserved while you sign in.'}
              </span>
              <Button
                type="button"
                variant="primary"
                size="sm"
                className="ydc-cta-gradient"
                onClick={() => onNavigatePath('/login')}
              >
                {isRtl ? 'تسجيل الدخول' : 'Sign In'}
              </Button>
            </div>
          ) : null}

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="ydc-cta-gradient"
              disabled={submitting}
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {submitting
                  ? isRtl
                    ? 'جارٍ الإرسال...'
                    : 'Posting...'
                  : isRtl
                    ? 'إرسال التعليق'
                    : 'Post Comment'}
              </span>
            </Button>
          </div>
        </form>

        <div className="space-y-3 pt-2 border-t border-[var(--ydc-border)]">
          {isLoadingComments && comments.length === 0 ? (
            <SkeletonBlock lines={3} />
          ) : comments.length === 0 ? (
            <p className="text-sm text-[var(--ydc-text-muted)] py-3 text-center">
              {isRtl
                ? 'لا توجد تعليقات بعد — كن أول من يشارك في النقاش.'
                : 'No comments yet — be the first to contribute.'}
            </p>
          ) : (
            comments.map((comment) => {
              const commentAuthor = membersById.get(comment.authorId);
              return (
                <div
                  key={comment.id}
                  className="rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface)] p-4 space-y-2 text-start"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AuthorAvatar
                        name={comment.authorName}
                        avatarUrl={commentAuthor?.avatarUrl}
                        size="sm"
                      />
                      <div className="min-w-0 flex flex-wrap items-center gap-x-2">
                        <span className="text-xs font-bold text-[var(--ydc-text)] truncate">
                          {comment.authorName}
                        </span>
                        <span aria-hidden="true" className="text-xs text-[var(--ydc-text-muted)]">
                          ·
                        </span>
                        <span className="text-[11px] text-[var(--ydc-accent-text)] font-medium truncate">
                          {comment.authorRole}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] text-[var(--ydc-text-muted)] shrink-0">
                      {comment.createdAtLabel}
                    </span>
                  </div>

                  <SafeMarkdown content={comment.body} stripCode className="text-sm" />

                  {comment.isAcceptedAnswer ? (
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ydc-success-text)]">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isRtl ? 'إجابة مجربة ومعتمدة' : 'Verified solution'}</span>
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
