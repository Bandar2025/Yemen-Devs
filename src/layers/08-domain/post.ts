import type { CommunityPost, CommentItem, FeedSortTab, PostKind, QuestionStatus } from './community';

export type DbPostType = 'idea' | 'question' | 'problem' | 'discussion';
export type DbPostStatus = 'published' | 'draft' | 'hidden';
export type ReactionTargetType = 'post' | 'comment';
export type ReactionKind = 'like' | 'bookmark';

export interface Tag {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
}

export interface PostAuthorSummary {
  readonly id: string;
  readonly displayName: string;
  readonly username: string;
  readonly avatarUrl?: string;
  readonly roleTitleAr: string;
  readonly roleTitleEn: string;
}

export interface Post {
  readonly id: string;
  readonly authorId: string;
  readonly type: DbPostType;
  readonly title: string;
  readonly bodyMd: string;
  readonly status: DbPostStatus;
  readonly tags: readonly string[];
  readonly likesCount: number;
  readonly commentsCount: number;
  readonly likedByMe: boolean;
  readonly bookmarkedByMe: boolean;
  readonly environmentStack?: string;
  readonly questionStatus?: QuestionStatus;
  readonly discussionStance?: string;
  readonly categoryAr: string;
  readonly categoryEn: string;
  readonly author?: PostAuthorSummary;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly deletedAt: string | null;
}

export interface Comment {
  readonly id: string;
  readonly postId: string;
  readonly authorId: string;
  readonly bodyMd: string;
  readonly isAcceptedAnswer: boolean;
  readonly likesCount: number;
  readonly likedByMe: boolean;
  readonly author?: PostAuthorSummary;
  readonly createdAt: string;
  readonly deletedAt: string | null;
}

export interface Reaction {
  readonly id: string;
  readonly profileId: string;
  readonly targetType: ReactionTargetType;
  readonly targetId: string;
  readonly kind: ReactionKind;
  readonly createdAt: string;
}

export interface CreatePostPayload {
  readonly type: DbPostType;
  readonly title: string;
  readonly bodyMd: string;
  readonly status?: Exclude<DbPostStatus, 'hidden'>;
  readonly tags?: readonly string[];
  readonly environmentStack?: string;
  readonly discussionStance?: string;
  readonly categoryAr?: string;
  readonly categoryEn?: string;
}

export interface UpdatePostPayload {
  readonly title?: string;
  readonly bodyMd?: string;
  readonly status?: DbPostStatus;
  readonly questionStatus?: QuestionStatus;
  readonly tags?: readonly string[];
  readonly environmentStack?: string;
}

export interface CreateCommentPayload {
  readonly bodyMd: string;
}

export interface ToggleReactionPayload {
  readonly targetType: ReactionTargetType;
  readonly targetId: string;
  readonly kind: ReactionKind;
}

export interface ReactionToggleResult {
  readonly active: boolean;
  readonly targetType: ReactionTargetType;
  readonly targetId: string;
  readonly kind: ReactionKind;
}

export interface PostListQuery {
  readonly limit?: number;
  readonly offset?: number;
  readonly type?: DbPostType;
  readonly tab?: FeedSortTab;
  readonly search?: string;
  readonly tag?: string;
}

export interface PaginatedPostsResult {
  readonly items: readonly Post[];
  readonly total: number;
  readonly hasMore: boolean;
  readonly nextOffset: number;
}

export function mapDbPostTypeToKind(type: DbPostType): PostKind {
  if (type === 'discussion') return 'discussion';
  if (type === 'question' || type === 'problem') return 'question';
  return 'feed';
}

export function mapPostKindToDbType(kind: PostKind): DbPostType {
  if (kind === 'discussion') return 'discussion';
  if (kind === 'question') return 'question';
  return 'idea';
}

export function formatRelativeDateLabel(isoString: string, locale: 'ar' | 'en'): string {
  const ts = new Date(isoString).getTime();
  if (!Number.isFinite(ts)) {
    return locale === 'ar' ? 'الآن' : 'Just now';
  }
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return locale === 'ar' ? 'الآن' : 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return locale === 'ar' ? `منذ ${diffMin} د` : `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return locale === 'ar' ? `منذ ${diffHours} س` : `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return locale === 'ar' ? `منذ ${diffDays} ي` : `${diffDays}d ago`;
  return new Date(ts).toLocaleDateString(locale === 'ar' ? 'ar-YE' : 'en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function toCommunityPost(post: Post): CommunityPost {
  const kind = mapDbPostTypeToKind(post.type);
  const plain = post.bodyMd.replace(/```[\s\S]*?```/g, '').replace(/[#>*_`[\]]/g, '').trim();
  const excerpt = plain.length > 160 ? `${plain.slice(0, 157)}...` : plain || post.title;
  const wordCount = Math.max(1, post.bodyMd.trim().split(/\s+/).length);

  return {
    id: post.id,
    kind,
    authorId: post.authorId,
    title: post.title,
    excerpt,
    body: post.bodyMd,
    categoryAr: post.categoryAr,
    categoryEn: post.categoryEn,
    tags: post.tags,
    createdAtIso: post.createdAt,
    createdAtLabelAr: formatRelativeDateLabel(post.createdAt, 'ar'),
    createdAtLabelEn: formatRelativeDateLabel(post.createdAt, 'en'),
    readMinutes: Math.max(1, Math.ceil(wordCount / 180)),
    likesCount: post.likesCount,
    commentsCount: post.commentsCount,
    discussionStanceAr: post.discussionStance,
    questionStatus: post.questionStatus ?? (kind === 'question' ? 'open' : undefined),
    environmentStack: post.environmentStack,
    origin: 'supabase-session',
  };
}

export function toCommentItem(comment: Comment): CommentItem {
  return {
    id: comment.id,
    postId: comment.postId,
    authorId: comment.authorId,
    authorName: comment.author?.displayName || 'مطور في المجتمع',
    authorRole: comment.author?.roleTitleAr || 'عضو المجتمع',
    body: comment.bodyMd,
    createdAtLabel: formatRelativeDateLabel(comment.createdAt, 'ar'),
    isAcceptedAnswer: comment.isAcceptedAnswer,
    origin: 'supabase-session',
  };
}
