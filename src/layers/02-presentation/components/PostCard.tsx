import React, { memo, useState } from 'react';
import { Bookmark, Heart, MessageSquare } from 'lucide-react';
import { AuthorAvatar } from '../../03-design-system';
import { useCommunityState } from '../../04-ui-state';
import type { CommunityPost, RouteId } from '../../08-domain';

interface PostCardProps {
  readonly post: CommunityPost;
  readonly onNavigate: (id: RouteId) => void;
}

const PostCardBase: React.FC<PostCardProps> = ({ post, onNavigate }) => {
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
    setGlobalSearch,
  } = useCommunityState();

  const [expanded, setExpanded] = useState(false);
  const author = membersById.get(post.authorId);
  const authorName = author
    ? isRtl
      ? author.nameAr
      : author.nameEn
    : isRtl
      ? 'عضو المجتمع'
      : 'Community Member';

  const isLiked = likedPostIds.has(post.id);
  const isSaved = bookmarkedIds.has(post.id);
  const totalLikes = post.likesCount + (isLiked ? 1 : 0);
  const totalComments = post.commentsCount + (extraCommentsCountByPost.get(post.id) ?? 0);

  return (
    <article className="ydc-code-card rounded-2xl p-5 sm:p-6 space-y-4 group">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => author && inspectMemberProfile(author.id, onNavigate)}
          aria-label={authorName}
          className="shrink-0 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--ydc-accent)]"
        >
          <AuthorAvatar name={authorName} size="md" />
        </button>

        <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-start">
          <button
            type="button"
            onClick={() => author && inspectMemberProfile(author.id, onNavigate)}
            className="text-sm font-bold text-[var(--ydc-text)] hover:text-[var(--ydc-accent-text)] hover:underline cursor-pointer truncate"
          >
            {authorName}
          </button>
          <span aria-hidden="true" className="text-[var(--ydc-text-muted)] text-xs">
            ·
          </span>
          <span className="text-xs text-[var(--ydc-text-muted)] whitespace-nowrap">
            {isRtl ? post.createdAtLabelAr : post.createdAtLabelEn}
          </span>
        </div>
      </div>

      <div className="space-y-2.5 text-start">
        <h2 className="text-lg sm:text-[1.1875rem] font-bold leading-snug text-[var(--ydc-text)] group-hover:text-[var(--ydc-accent-text)] transition-colors duration-150">
          {post.title}
        </h2>

        <p className="ydc-body-text text-[var(--ydc-text-secondary)]">
          {expanded ? post.body : post.excerpt}
        </p>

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

      {post.tags.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ydc-text-muted)]">
          {post.tags.map((tag, index) => (
            <React.Fragment key={tag}>
              {index > 0 ? <span aria-hidden="true">·</span> : null}
              <button
                type="button"
                onClick={() => setGlobalSearch(tag)}
                className="font-mono-tabular hover:text-[var(--ydc-accent-text)] hover:underline cursor-pointer"
              >
                #{tag}
              </button>
            </React.Fragment>
          ))}
        </div>
      ) : null}

      <div className="pt-3.5 border-t border-[var(--ydc-border)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleLikePost(post.id)}
            aria-pressed={isLiked}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap transition-[background-color,color,box-shadow] duration-150 cursor-pointer ${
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
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ydc-text-secondary)] hover:bg-[var(--ydc-surface-muted)] hover:text-[var(--ydc-text)] whitespace-nowrap transition-colors duration-150 cursor-pointer"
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
          className={`min-h-[40px] px-3.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap transition-colors duration-150 cursor-pointer ${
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
    </article>
  );
};

export const PostCard = memo(PostCardBase);
PostCard.displayName = 'PostCard';
