import React, { memo, useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ExternalLink,
  Heart,
  Link2,
  MessageSquare,
  Share2,
} from 'lucide-react';
import { AuthorAvatar, usePointerTilt3D } from '../../03-design-system';
import { useCommunityState } from '../../04-ui-state';
import { stripCodeFromMarkdown, type CommunityPost, type RouteId } from '../../08-domain';
import { SafeMarkdown } from './SafeMarkdown';

interface PostCardProps {
  readonly post: CommunityPost;
  readonly onNavigate: (id: RouteId) => void;
  readonly onNavigatePath?: (path: string) => void;
}

const PostCardBase: React.FC<PostCardProps> = ({ post, onNavigate, onNavigatePath }) => {
  const {
    isRtl,
    membersById,
    likedPostIds,
    bookmarkedIds,
    toggleLikePost,
    toggleBookmark,
    setActiveThreadPostId,
    extraCommentsCountByPost,
    inspectMemberProfile,
    notifyToast,
  } = useCommunityState();

  const tiltHandlers = usePointerTilt3D<HTMLElement>();
  const [expanded, setExpanded] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const shareMenuRef = useRef<HTMLDivElement | null>(null);
  const cleanTitle = stripCodeFromMarkdown(post.title);
  const cleanExcerpt = stripCodeFromMarkdown(post.excerpt);

  const author = membersById.get(post.authorId);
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
      ? 'مطور'
      : 'Developer';

  const isLiked = likedPostIds.has(post.id);
  const isSaved = bookmarkedIds.has(post.id);
  const totalLikes = post.likesCount + (isLiked ? 1 : 0);
  const totalComments = post.commentsCount + (extraCommentsCountByPost.get(post.id) ?? 0);

  const postPath = `/posts/${encodeURIComponent(post.id)}`;
  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${postPath}`
      : postPath;

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!shareOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(event.target as Node)) {
        setShareOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShareOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [shareOpen]);

  const handleCopyDirectLink = async () => {
    let copied = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied && typeof document !== 'undefined') {
      try {
        const temp = document.createElement('textarea');
        temp.value = shareUrl;
        temp.setAttribute('readonly', '');
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        copied = document.execCommand('copy');
        document.body.removeChild(temp);
      } catch {
        copied = false;
      }
    }

    setCopiedLink(true);
    setShareOpen(false);
    notifyToast(
      copied ? 'تم نسخ الرابط المباشر للمنشور بنجاح' : 'تم تجهيز رابط المنشور للمشاركة',
      copied ? 'Direct post link copied successfully' : 'Post link ready to share',
    );
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: cleanTitle,
        text: cleanExcerpt,
        url: shareUrl,
      });
      setShareOpen(false);
      notifyToast('تمت مشاركة المنشور بنجاح', 'Post shared successfully');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      await handleCopyDirectLink();
    }
  };

  const xShareHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(cleanTitle)}&url=${encodeURIComponent(shareUrl)}`;
  const linkedInShareHref = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
  const whatsAppShareHref = `https://wa.me/?text=${encodeURIComponent(`${cleanTitle}\n${shareUrl}`)}`;

  return (
    <article
      {...tiltHandlers}
      className="ydc-code-card ydc-3d-card rounded-2xl p-4 sm:p-5 lg:p-6 space-y-3 sm:space-y-4 group"
    >
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={() => author && inspectMemberProfile(author.id, onNavigate)}
          aria-label={authorName}
          className="shrink-0 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
        >
          <AuthorAvatar name={authorName} avatarUrl={author?.avatarUrl} size="md" />
        </button>

        <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-start">
          <button
            type="button"
            onClick={() => author && inspectMemberProfile(author.id, onNavigate)}
            className="text-xs sm:text-sm font-bold text-[var(--ydc-text)] hover:text-[var(--ydc-accent-text)] hover:underline cursor-pointer truncate max-w-[180px] sm:max-w-none"
          >
            {authorName}
          </button>
          <span aria-hidden="true" className="text-[var(--ydc-text-muted)] text-xs">
            ·
          </span>
          <span className="text-[11px] sm:text-xs font-medium text-[var(--ydc-accent-text)] truncate max-w-[160px] sm:max-w-none">
            {authorRole}
          </span>
          <span aria-hidden="true" className="text-[var(--ydc-text-muted)] text-xs">
            ·
          </span>
          <span className="text-[11px] sm:text-xs text-[var(--ydc-text-muted)] whitespace-nowrap">
            {isRtl ? post.createdAtLabelAr : post.createdAtLabelEn}
          </span>
        </div>
      </div>

      <div className="space-y-2 text-start">
        <h2 className="text-[1.0625rem] sm:text-lg lg:text-[1.25rem] font-extrabold tracking-tight leading-snug text-[var(--ydc-text)] group-hover:text-[var(--ydc-accent-text)] transition-colors duration-200">
          {onNavigatePath ? (
            <button
              type="button"
              onClick={() => onNavigatePath(postPath)}
              className="text-start hover:underline cursor-pointer"
            >
              {cleanTitle}
            </button>
          ) : (
            cleanTitle
          )}
        </h2>

        {expanded ? (
          <SafeMarkdown content={post.body} stripCode />
        ) : (
          <p className="ydc-body-text text-sm sm:text-[0.90625rem] text-[var(--ydc-text-secondary)]">
            {cleanExcerpt}
          </p>
        )}

        {post.body !== post.excerpt ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="text-xs font-semibold text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
          >
            {expanded
              ? isRtl
                ? 'إظهار ملخص أقل'
                : 'Show less'
              : isRtl
                ? 'قراءة المنشور كاملًا'
                : 'Read full post'}
          </button>
        ) : null}
      </div>

      <div className="pt-3 border-t border-[var(--ydc-border)] flex items-center justify-between gap-1.5 sm:gap-2">
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => toggleLikePost(post.id)}
            aria-pressed={isLiked}
            aria-label={isRtl ? `إعجاب (${totalLikes})` : `Like (${totalLikes})`}
            className={`min-h-[42px] sm:min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-[background-color,color,box-shadow] duration-150 cursor-pointer ${
              isLiked
                ? 'bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)] shadow-[var(--ydc-glow-accent)]'
                : 'text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)]'
            }`}
          >
            <Heart
              className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            <span className="tabular-nums-data">{totalLikes}</span>
            <span className="hidden sm:inline">{isRtl ? 'إعجاب' : 'Like'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveThreadPostId(post.id)}
            aria-label={isRtl ? `التعليقات (${totalComments})` : `Comments (${totalComments})`}
            className="min-h-[42px] sm:min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)] whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
            <span className="tabular-nums-data">{totalComments}</span>
            <span className="hidden sm:inline">{isRtl ? 'تعليق' : 'Comments'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 relative shrink-0" ref={shareMenuRef}>
          <button
            type="button"
            onClick={() => setShareOpen((prev) => !prev)}
            aria-expanded={shareOpen}
            aria-haspopup="menu"
            aria-label={isRtl ? 'مشاركة المنشور' : 'Share post'}
            className={`min-h-[42px] sm:min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
              shareOpen || copiedLink
                ? 'bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)]'
                : 'text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)]'
            }`}
          >
            {copiedLink ? (
              <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--ydc-success-text)]" aria-hidden="true" />
            ) : (
              <Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
            )}
            <span>
              {copiedLink
                ? isRtl
                  ? 'تم النسخ'
                  : 'Copied'
                : isRtl
                  ? 'مشاركة'
                  : 'Share'}
            </span>
          </button>

          {shareOpen ? (
            <div
              role="menu"
              aria-label={isRtl ? 'خيارات مشاركة المنشور' : 'Post share options'}
              className="absolute bottom-full end-0 mb-2 w-56 sm:w-60 max-w-[calc(100vw-2.5rem)] rounded-2xl ydc-elevated-surface border border-[var(--ydc-border-strong)] p-1.5 z-30 space-y-0.5 text-start"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => void handleCopyDirectLink()}
                className="w-full min-h-[36px] px-3 py-1.5 rounded-xl flex items-center gap-2.5 text-xs font-semibold text-[var(--ydc-text)] hover:bg-[var(--ydc-accent-soft)] hover:text-[var(--ydc-accent-text)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{isRtl ? 'نسخ الرابط المباشر' : 'Copy direct link'}</span>
              </button>

              {canNativeShare ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleNativeShare()}
                  className="w-full min-h-[36px] px-3 py-1.5 rounded-xl flex items-center gap-2.5 text-xs font-semibold text-[var(--ydc-text)] hover:bg-[var(--ydc-accent-soft)] hover:text-[var(--ydc-accent-text)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{isRtl ? 'مشاركة عبر الجهاز' : 'Share via device'}</span>
                </button>
              ) : null}

              <div className="my-1 border-t border-[var(--ydc-border)]" />

              <a
                href={xShareHref}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                onClick={() => {
                  setShareOpen(false);
                  notifyToast('تم تجهيز المنشور للمشاركة على X', 'Opened share link for X');
                }}
                className="w-full min-h-[36px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2 text-xs font-medium text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)] transition-colors whitespace-nowrap"
              >
                <span>{isRtl ? 'مشاركة على X (تويتر)' : 'Share on X'}</span>
                <ExternalLink className="w-3 h-3 opacity-70 shrink-0" aria-hidden="true" />
              </a>

              <a
                href={linkedInShareHref}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                onClick={() => {
                  setShareOpen(false);
                  notifyToast('تم تجهيز المنشور للمشاركة على LinkedIn', 'Opened share link for LinkedIn');
                }}
                className="w-full min-h-[36px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2 text-xs font-medium text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)] transition-colors whitespace-nowrap"
              >
                <span>{isRtl ? 'مشاركة على LinkedIn' : 'Share on LinkedIn'}</span>
                <ExternalLink className="w-3 h-3 opacity-70 shrink-0" aria-hidden="true" />
              </a>

              <a
                href={whatsAppShareHref}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                onClick={() => {
                  setShareOpen(false);
                  notifyToast('تم تجهيز المنشور للمشاركة عبر WhatsApp', 'Opened share link for WhatsApp');
                }}
                className="w-full min-h-[36px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2 text-xs font-medium text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)] transition-colors whitespace-nowrap"
              >
                <span>{isRtl ? 'مشاركة عبر WhatsApp' : 'Share on WhatsApp'}</span>
                <ExternalLink className="w-3 h-3 opacity-70 shrink-0" aria-hidden="true" />
              </a>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => toggleBookmark(post.id)}
            aria-pressed={isSaved}
            aria-label={isSaved ? (isRtl ? 'إزالة الحفظ' : 'Remove bookmark') : isRtl ? 'حفظ' : 'Save'}
            className={`min-h-[42px] sm:min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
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
      </div>
    </article>
  );
};

export const PostCard = memo(PostCardBase);
PostCard.displayName = 'PostCard';
