import React, { useState } from 'react';
import { Bookmark, Heart, MessageSquare } from 'lucide-react';
import { useCommunityState } from '../../04-ui-state';
import { Card } from '../../03-design-system';
import type { CommunityPost, RouteId } from '../../08-domain';

interface PostCardProps {
  readonly post: CommunityPost;
  readonly onNavigate: (id: RouteId) => void;
}

export const PostCard: React.FC<PostCardProps> = ({ post, onNavigate }) => {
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
  } = useCommunityState();

  const [expanded, setExpanded] = useState(false);
  const author = membersById.get(post.authorId);
  const isLiked = likedPostIds.has(post.id);
  const isSaved = bookmarkedIds.has(post.id);
  const totalLikes = post.likesCount + (isLiked ? 1 : 0);
  const totalComments = post.commentsCount + (extraCommentsCountByPost.get(post.id) ?? 0);

  return (
    <Card as="article" className="transition-colors duration-150">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ydc-text-muted)]">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => author && inspectMemberProfile(author.id, onNavigate)}
            className="font-medium text-[var(--ydc-text)] hover:underline cursor-pointer truncate"
          >
            {author ? (isRtl ? author.nameAr : author.nameEn) : isRtl ? 'عضو تجريبي' : 'Demo Member'}
          </button>
          <span aria-hidden="true">·</span>
          <span>{isRtl ? post.categoryAr : post.categoryEn}</span>
          <span aria-hidden="true">·</span>
          <span>{isRtl ? post.createdAtLabelAr : post.createdAtLabelEn}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums-data">
            {isRtl ? `${post.readMinutes} د قراءة` : `${post.readMinutes} min read`}
          </span>
        </div>

        <span className="text-[11px] font-medium text-[var(--ydc-accent-text)]">
          {post.origin === 'local-session'
            ? isRtl
              ? 'معاينة محلية'
              : 'Local preview'
            : isRtl
              ? 'بيانات Demo'
              : 'Demo seed'}
        </span>
      </div>

      <h2 className="mt-2.5 text-base sm:text-lg font-semibold text-[var(--ydc-text)] leading-snug">
        {post.title}
      </h2>

      <p className="mt-2 text-sm text-[var(--ydc-text-secondary)] leading-relaxed">
        {expanded ? post.body : post.excerpt}
      </p>

      {post.body !== post.excerpt ? (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-1.5 text-xs font-medium text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
        >
          {expanded
            ? isRtl
              ? 'إظهار ملخص أقل'
              : 'Show less'
            : isRtl
              ? 'قراءة النص كاملًا'
              : 'Read full post'}
        </button>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ydc-text-muted)]">
        {post.tags.map((tag, index) => (
          <React.Fragment key={tag}>
            {index > 0 ? <span aria-hidden="true">·</span> : null}
            <span className="font-mono-tabular">#{tag}</span>
          </React.Fragment>
        ))}
      </div>

      <div className="mt-4 pt-3 border-t border-[var(--ydc-border)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => toggleLikePost(post.id)}
            aria-pressed={isLiked}
            className={`min-h-[38px] px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
              isLiked
                ? 'bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)]'
                : 'text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)]'
            }`}
          >
            <Heart className="w-4 h-4" aria-hidden="true" />
            <span className="tabular-nums-data">{totalLikes}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveThreadPostId(post.id)}
            className="min-h-[38px] px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] transition-colors cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
            <span className="tabular-nums-data">{totalComments}</span>
            <span>{isRtl ? 'تعليق' : 'Comments'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => toggleBookmark(post.id)}
          aria-pressed={isSaved}
          className={`min-h-[38px] px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
            isSaved
              ? 'bg-[var(--ydc-surface-muted)] text-[var(--ydc-text)]'
              : 'text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)]'
          }`}
        >
          <Bookmark className="w-4 h-4" aria-hidden="true" />
          <span>{isSaved ? (isRtl ? 'محفوظ محليًا' : 'Saved locally') : isRtl ? 'حفظ' : 'Save'}</span>
        </button>
      </div>
    </Card>
  );
};
