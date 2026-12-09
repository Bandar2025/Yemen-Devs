// ==============================================================================
// Yemen Developers Community — Client Forum Adapter (Layer 12)
// Communicates with Express BFF (/api/posts, /api/comments, /api/reactions)
// using HttpOnly session cookies (never exposes tokens in browser storage).
// ==============================================================================

import type {
  Comment,
  CreateCommentPayload,
  CreatePostPayload,
  PaginatedPostsResult,
  Post,
  PostListQuery,
  ReactionToggleResult,
  ToggleReactionPayload,
  UpdatePostPayload,
} from '../08-domain';
import type {
  ICommentContract,
  IPostContract,
  IReactionContract,
} from '../11-repository-contracts';
import { AuthApiError } from './ClientAuthAdapter';

async function parseForumJson<T>(res: Response): Promise<T> {
  let json: { ok?: boolean; data?: T; error?: string };
  try {
    json = (await res.json()) as { ok?: boolean; data?: T; error?: string };
  } catch {
    throw new AuthApiError('استجابة غير صالحة من خادم المنتدى.', res.status);
  }
  if (!res.ok || !json.ok) {
    throw new AuthApiError(json.error || 'تعذر تنفيذ العملية على الخادم.', res.status);
  }
  return json.data as T;
}

export class ClientPostAdapter
  implements IPostContract, ICommentContract, IReactionContract
{
  async listPosts(query: PostListQuery = {}): Promise<PaginatedPostsResult> {
    const params = new URLSearchParams();
    if (query.limit !== undefined) params.set('limit', String(query.limit));
    if (query.offset !== undefined) params.set('offset', String(query.offset));
    if (query.type) params.set('type', query.type);
    if (query.tab) params.set('tab', query.tab);
    if (query.search) params.set('search', query.search);
    if (query.tag) params.set('tag', query.tag);

    const qs = params.toString();
    const res = await fetch(qs ? `/api/posts?${qs}` : '/api/posts', {
      credentials: 'include',
    });
    return parseForumJson<PaginatedPostsResult>(res);
  }

  async searchPosts(query: string, limit = 6): Promise<readonly Post[]> {
    const cleaned = query.trim();
    if (!cleaned) return [];
    const params = new URLSearchParams({
      q: cleaned,
      limit: String(limit),
    });
    const res = await fetch(`/api/search?${params.toString()}`, {
      credentials: 'include',
    });
    const data = await parseForumJson<{ posts: readonly Post[] }>(res);
    return data.posts ?? [];
  }

  async getPostById(id: string): Promise<Post | null> {
    const res = await fetch(`/api/posts?limit=1&search=${encodeURIComponent(id)}`, {
      credentials: 'include',
    });
    if (res.status === 404) return null;
    const data = await parseForumJson<PaginatedPostsResult>(res);
    return data.items.find((item) => item.id === id) ?? null;
  }

  async createPost(payload: CreatePostPayload): Promise<Post> {
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return parseForumJson<Post>(res);
  }

  async updatePost(id: string, payload: UpdatePostPayload): Promise<Post> {
    const res = await fetch(`/api/posts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return parseForumJson<Post>(res);
  }

  async deletePost(id: string): Promise<boolean> {
    const res = await fetch(`/api/posts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'include',
    });
    if (res.status === 404) return false;
    await parseForumJson<{ deleted: boolean }>(res);
    return true;
  }

  async listCommentsByPostId(postId: string): Promise<readonly Comment[]> {
    const res = await fetch(`/api/posts/${encodeURIComponent(postId)}/comments`, {
      credentials: 'include',
    });
    return parseForumJson<readonly Comment[]>(res);
  }

  async createComment(postId: string, payload: CreateCommentPayload): Promise<Comment> {
    const res = await fetch(`/api/posts/${encodeURIComponent(postId)}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return parseForumJson<Comment>(res);
  }

  async deleteComment(commentId: string): Promise<boolean> {
    const res = await fetch(`/api/comments/${encodeURIComponent(commentId)}`, {
      method: 'DELETE',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'include',
    });
    if (res.status === 404) return false;
    await parseForumJson<{ deleted: boolean }>(res);
    return true;
  }

  async addReaction(payload: ToggleReactionPayload): Promise<ReactionToggleResult> {
    const res = await fetch('/api/reactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return parseForumJson<ReactionToggleResult>(res);
  }

  async removeReaction(payload: ToggleReactionPayload): Promise<ReactionToggleResult> {
    const res = await fetch('/api/reactions', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return parseForumJson<ReactionToggleResult>(res);
  }
}
