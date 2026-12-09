// ==============================================================================
// Yemen Developers Community — In-Memory Demo Forum Repository (Layer 12 Server)
// Implements IPostContract, ICommentContract, and IReactionContract for Demo/Test mode.
// ==============================================================================

import {
  mapPostKindToDbType,
  type Comment,
  type CreateCommentPayload,
  type CreatePostPayload,
  type PaginatedPostsResult,
  type Post,
  type PostListQuery,
  type ReactionKind,
  type ReactionToggleResult,
  type ToggleReactionPayload,
  type UpdatePostPayload,
} from '../../08-domain';
import type {
  ICommentContract,
  IPostContract,
  IReactionContract,
} from '../../11-repository-contracts';
import { DEMO_COMMUNITY_SNAPSHOT } from '../demoSeedData';
import type { InMemoryDemoAuthAdapter } from './InMemoryDemoAuthAdapter';

interface StoredReaction {
  readonly profileId: string;
  readonly targetType: 'post' | 'comment';
  readonly targetId: string;
  readonly kind: ReactionKind;
}

export class InMemoryDemoForumRepository
  implements IPostContract, ICommentContract, IReactionContract
{
  private readonly posts: Post[] = [];
  private readonly comments: Comment[] = [];
  private readonly reactions: StoredReaction[] = [];
  private readonly authAdapter: InMemoryDemoAuthAdapter;

  constructor(authAdapter: InMemoryDemoAuthAdapter) {
    this.authAdapter = authAdapter;
    const memberMap = new Map(DEMO_COMMUNITY_SNAPSHOT.members.map((m) => [m.id, m]));

    for (const seedPost of DEMO_COMMUNITY_SNAPSHOT.posts) {
      const member = memberMap.get(seedPost.authorId);
      this.posts.push({
        id: seedPost.id,
        authorId: seedPost.authorId,
        type: mapPostKindToDbType(seedPost.kind),
        title: seedPost.title,
        bodyMd: seedPost.body,
        status: 'published',
        tags: [...seedPost.tags],
        likesCount: seedPost.likesCount,
        commentsCount: seedPost.commentsCount,
        likedByMe: false,
        bookmarkedByMe: false,
        environmentStack: seedPost.environmentStack,
        questionStatus: seedPost.questionStatus,
        discussionStance: seedPost.discussionStanceAr,
        categoryAr: seedPost.categoryAr,
        categoryEn: seedPost.categoryEn,
        author: member
          ? {
              id: member.id,
              displayName: member.nameAr,
              username: member.handle,
              roleTitleAr: member.roleTitleAr,
              roleTitleEn: member.roleTitleEn,
            }
          : undefined,
        createdAt: seedPost.createdAtIso,
        updatedAt: seedPost.createdAtIso,
        deletedAt: null,
      });
    }

    for (const seedComment of DEMO_COMMUNITY_SNAPSHOT.comments) {
      this.comments.push({
        id: seedComment.id,
        postId: seedComment.postId,
        authorId: seedComment.authorId,
        bodyMd: seedComment.body,
        isAcceptedAnswer: Boolean(seedComment.isAcceptedAnswer),
        likesCount: 0,
        likedByMe: false,
        author: {
          id: seedComment.authorId,
          displayName: seedComment.authorName,
          username: seedComment.authorId,
          roleTitleAr: seedComment.authorRole,
          roleTitleEn: seedComment.authorRole,
        },
        createdAt: new Date().toISOString(),
        deletedAt: null,
      });
    }
  }

  private async resolveViewerId(accessToken?: string): Promise<string | null> {
    if (!accessToken) return null;
    const user = await this.authAdapter.getCurrentUser(accessToken);
    return user?.id ?? null;
  }

  private withLiveCounts(post: Post, viewerId: string | null): Post {
    const baseLikes = DEMO_COMMUNITY_SNAPSHOT.posts.find((p) => p.id === post.id)?.likesCount ?? 0;
    const extraLikes = this.reactions.filter(
      (r) => r.targetType === 'post' && r.targetId === post.id && r.kind === 'like',
    ).length;
    const activeComments = this.comments.filter(
      (c) => c.postId === post.id && c.deletedAt === null,
    ).length;
    const seedCommentCount = DEMO_COMMUNITY_SNAPSHOT.comments.filter(
      (c) => c.postId === post.id,
    ).length;
    const baseComments = Math.max(
      DEMO_COMMUNITY_SNAPSHOT.posts.find((p) => p.id === post.id)?.commentsCount ?? 0,
      seedCommentCount,
    );

    const likedByMe = Boolean(
      viewerId &&
        this.reactions.some(
          (r) =>
            r.profileId === viewerId &&
            r.targetType === 'post' &&
            r.targetId === post.id &&
            r.kind === 'like',
        ),
    );
    const bookmarkedByMe = Boolean(
      viewerId &&
        this.reactions.some(
          (r) =>
            r.profileId === viewerId &&
            r.targetType === 'post' &&
            r.targetId === post.id &&
            r.kind === 'bookmark',
        ),
    );

    return {
      ...post,
      likesCount: baseLikes + extraLikes,
      commentsCount: Math.max(baseComments, activeComments),
      likedByMe,
      bookmarkedByMe,
    };
  }

  async listPosts(query: PostListQuery = {}, accessToken?: string): Promise<PaginatedPostsResult> {
    const viewerId = await this.resolveViewerId(accessToken);
    const limit = Math.min(Math.max(query.limit ?? 10, 1), 50);
    const offset = Math.max(query.offset ?? 0, 0);

    let list = this.posts
      .filter((p) => p.deletedAt === null && p.status === 'published')
      .map((p) => this.withLiveCounts(p, viewerId));

    if (query.type) {
      list = list.filter((p) => p.type === query.type);
    }

    if (query.search?.trim()) {
      const needle = query.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(needle) ||
          p.bodyMd.toLowerCase().includes(needle) ||
          p.tags.some((t) => t.toLowerCase().includes(needle)),
      );
    }

    if (query.tag?.trim()) {
      const tagNeedle = query.tag.trim().toLowerCase();
      list = list.filter((p) => p.tags.some((t) => t.toLowerCase() === tagNeedle));
    }

    if (query.tab === 'active') {
      list.sort(
        (a, b) => b.likesCount + b.commentsCount * 2 - (a.likesCount + a.commentsCount * 2),
      );
    } else {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    const items = list.slice(offset, offset + limit);
    const nextOffset = offset + items.length;
    return {
      items,
      total: list.length,
      hasMore: nextOffset < list.length,
      nextOffset,
    };
  }

  async searchPosts(query: string, limit = 8, accessToken?: string): Promise<readonly Post[]> {
    const res = await this.listPosts(
      { search: query, limit: Math.min(Math.max(limit, 1), 20), offset: 0 },
      accessToken,
    );
    return res.items;
  }

  async getPostById(id: string, accessToken?: string): Promise<Post | null> {
    const viewerId = await this.resolveViewerId(accessToken);
    const found = this.posts.find((p) => p.id === id && p.deletedAt === null);
    return found ? this.withLiveCounts(found, viewerId) : null;
  }

  async createPost(payload: CreatePostPayload, accessToken?: string): Promise<Post> {
    const user = await this.authAdapter.getCurrentUser(accessToken);
    if (!user) {
      throw new Error('يرجى تسجيل الدخول للنشر في المنتدى.');
    }

    const nowIso = new Date().toISOString();
    const created: Post = {
      id: `demo-post-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      authorId: user.id,
      type: payload.type,
      title: payload.title,
      bodyMd: payload.bodyMd,
      status: payload.status ?? 'published',
      tags: payload.tags && payload.tags.length > 0 ? payload.tags : ['تقنية', 'اليمن'],
      likesCount: 0,
      commentsCount: 0,
      likedByMe: false,
      bookmarkedByMe: false,
      environmentStack: payload.environmentStack,
      questionStatus:
        payload.type === 'question' || payload.type === 'problem' ? 'open' : undefined,
      discussionStance: payload.discussionStance,
      categoryAr: payload.categoryAr ?? 'مشاركة مجتمعية',
      categoryEn: payload.categoryEn ?? 'Community Post',
      author: {
        id: user.id,
        displayName: user.displayName,
        username: user.username,
        roleTitleAr: user.role === 'admin' ? 'مدير المنصة' : 'مطور برمجيات',
        roleTitleEn: user.role === 'admin' ? 'Platform Admin' : 'Developer',
      },
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    };

    this.posts.unshift(created);
    return created;
  }

  async updatePost(id: string, payload: UpdatePostPayload, accessToken?: string): Promise<Post> {
    const user = await this.authAdapter.getCurrentUser(accessToken);
    if (!user) throw new Error('غير مصرح');

    const idx = this.posts.findIndex((p) => p.id === id && p.deletedAt === null);
    if (idx === -1) throw new Error('المنشور غير موجود.');

    const existing = this.posts[idx];
    const isStaff = user.isAdmin || user.role === 'moderator' || user.role === 'admin';
    if (existing.authorId !== user.id && !isStaff) {
      throw new Error('403 Forbidden: لا تملك صلاحية تعديل هذا المنشور.');
    }

    const updated: Post = {
      ...existing,
      ...(payload.title !== undefined ? { title: payload.title } : {}),
      ...(payload.bodyMd !== undefined ? { bodyMd: payload.bodyMd } : {}),
      ...(payload.status !== undefined ? { status: payload.status } : {}),
      ...(payload.questionStatus !== undefined ? { questionStatus: payload.questionStatus } : {}),
      ...(payload.tags !== undefined ? { tags: payload.tags } : {}),
      ...(payload.environmentStack !== undefined ? { environmentStack: payload.environmentStack } : {}),
      updatedAt: new Date().toISOString(),
    };
    this.posts[idx] = updated;
    return this.withLiveCounts(updated, user.id);
  }

  async deletePost(id: string, accessToken?: string): Promise<boolean> {
    const user = await this.authAdapter.getCurrentUser(accessToken);
    if (!user) throw new Error('غير مصرح');

    const idx = this.posts.findIndex((p) => p.id === id && p.deletedAt === null);
    if (idx === -1) return false;
    const existing = this.posts[idx];
    if (existing.authorId !== user.id && !user.isAdmin && user.role !== 'admin') {
      throw new Error('403 Forbidden: لا تملك صلاحية حذف هذا المنشور.');
    }
    this.posts[idx] = { ...existing, deletedAt: new Date().toISOString() };
    return true;
  }

  async listCommentsByPostId(postId: string, accessToken?: string): Promise<readonly Comment[]> {
    const viewerId = await this.resolveViewerId(accessToken);
    return this.comments
      .filter((c) => c.postId === postId && c.deletedAt === null)
      .map((c) => ({
        ...c,
        likesCount: this.reactions.filter(
          (r) => r.targetType === 'comment' && r.targetId === c.id && r.kind === 'like',
        ).length,
        likedByMe: Boolean(
          viewerId &&
            this.reactions.some(
              (r) =>
                r.profileId === viewerId &&
                r.targetType === 'comment' &&
                r.targetId === c.id &&
                r.kind === 'like',
            ),
        ),
      }));
  }

  async createComment(
    postId: string,
    payload: CreateCommentPayload,
    accessToken?: string,
  ): Promise<Comment> {
    const user = await this.authAdapter.getCurrentUser(accessToken);
    if (!user) {
      throw new Error('يرجى تسجيل الدخول لإضافة تعليق.');
    }
    const postExists = this.posts.some((p) => p.id === postId && p.deletedAt === null);
    if (!postExists) {
      throw new Error('المنشور غير موجود.');
    }

    const created: Comment = {
      id: `demo-comment-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      postId,
      authorId: user.id,
      bodyMd: payload.bodyMd,
      isAcceptedAnswer: false,
      likesCount: 0,
      likedByMe: false,
      author: {
        id: user.id,
        displayName: user.displayName,
        username: user.username,
        roleTitleAr: 'مطور برمجيات',
        roleTitleEn: 'Developer',
      },
      createdAt: new Date().toISOString(),
      deletedAt: null,
    };
    this.comments.push(created);
    return created;
  }

  async deleteComment(commentId: string, accessToken?: string): Promise<boolean> {
    const user = await this.authAdapter.getCurrentUser(accessToken);
    if (!user) throw new Error('غير مصرح');

    const idx = this.comments.findIndex((c) => c.id === commentId && c.deletedAt === null);
    if (idx === -1) return false;
    if (this.comments[idx].authorId !== user.id) {
      throw new Error('403 Forbidden: لا يمكن حذف تعليق مستخدم آخر.');
    }
    this.comments[idx] = { ...this.comments[idx], deletedAt: new Date().toISOString() };
    return true;
  }

  async addReaction(
    payload: ToggleReactionPayload,
    accessToken?: string,
  ): Promise<ReactionToggleResult> {
    const user = await this.authAdapter.getCurrentUser(accessToken);
    if (!user) {
      throw new Error('يرجى تسجيل الدخول لتسجيل التفاعل.');
    }

    const exists = this.reactions.some(
      (r) =>
        r.profileId === user.id &&
        r.targetType === payload.targetType &&
        r.targetId === payload.targetId &&
        r.kind === payload.kind,
    );
    if (!exists) {
      this.reactions.push({
        profileId: user.id,
        targetType: payload.targetType,
        targetId: payload.targetId,
        kind: payload.kind,
      });
    }

    return {
      active: true,
      targetType: payload.targetType,
      targetId: payload.targetId,
      kind: payload.kind,
    };
  }

  async removeReaction(
    payload: ToggleReactionPayload,
    accessToken?: string,
  ): Promise<ReactionToggleResult> {
    const user = await this.authAdapter.getCurrentUser(accessToken);
    if (!user) {
      throw new Error('يرجى تسجيل الدخول لإزالة التفاعل.');
    }

    const idx = this.reactions.findIndex(
      (r) =>
        r.profileId === user.id &&
        r.targetType === payload.targetType &&
        r.targetId === payload.targetId &&
        r.kind === payload.kind,
    );
    if (idx !== -1) {
      this.reactions.splice(idx, 1);
    }

    return {
      active: false,
      targetType: payload.targetType,
      targetId: payload.targetId,
      kind: payload.kind,
    };
  }
}
