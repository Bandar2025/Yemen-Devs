// ==============================================================================
// Yemen Developers Community — Supabase Comment Repository (Layer 12 Server)
// Enforces PostgreSQL RLS via caller JWT.
// ==============================================================================

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Comment, CreateCommentPayload, PostAuthorSummary } from '../../08-domain';
import type { ICommentContract } from '../../11-repository-contracts';
import type { SupabaseAdapterConfig } from './SupabaseAuthAdapter';

interface CommentRow {
  id: string;
  post_id: string;
  author_id: string;
  body_md: string;
  is_accepted_answer: boolean;
  created_at: string;
  deleted_at: string | null;
}

interface ProfileLookupRow {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
  role: string | null;
}

interface ReactionRow {
  target_id: string;
  profile_id: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

function isMissingRelationError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    Boolean(error.message?.includes('Could not find the table'))
  );
}

export class SupabaseCommentRepository implements ICommentContract {
  private readonly url: string;
  private readonly anonKey: string;

  constructor(config: Pick<SupabaseAdapterConfig, 'url' | 'anonKey'>) {
    this.url = config.url;
    this.anonKey = config.anonKey;
  }

  private createUserClient(accessToken?: string): SupabaseClient {
    return createClient(this.url, this.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: accessToken
        ? { headers: { Authorization: `Bearer ${accessToken}` } }
        : undefined,
    });
  }

  private async hydrateComments(
    client: SupabaseClient,
    rows: readonly CommentRow[],
    viewerId: string | null,
  ): Promise<readonly Comment[]> {
    if (rows.length === 0) return [];
    const authorIds = Array.from(new Set(rows.map((r) => r.author_id)));
    const commentIds = rows.map((r) => r.id);

    const [profilesRes, reactionsRes] = await Promise.all([
      client
        .from('profiles')
        .select('id,display_name,username,avatar_url,role')
        .in('id', authorIds),
      client
        .from('reactions')
        .select('target_id,profile_id')
        .eq('target_type', 'comment')
        .eq('kind', 'like')
        .in('target_id', commentIds),
    ]);

    const authorMap = new Map<string, PostAuthorSummary>();
    for (const p of (profilesRes.data ?? []) as ProfileLookupRow[]) {
      authorMap.set(p.id, {
        id: p.id,
        displayName: p.display_name || p.username || 'مطور في المجتمع',
        username: p.username || 'developer',
        avatarUrl: p.avatar_url && /^https?:\/\//i.test(p.avatar_url) ? p.avatar_url : undefined,
        roleTitleAr: p.role === 'admin' ? 'مدير المنصة' : p.role === 'moderator' ? 'مشرف تقني' : 'مطور برمجيات',
        roleTitleEn: p.role === 'admin' ? 'Platform Admin' : p.role === 'moderator' ? 'Moderator' : 'Software Developer',
      });
    }

    const likesMap = new Map<string, number>();
    const likedByMeSet = new Set<string>();
    for (const r of (reactionsRes.data ?? []) as ReactionRow[]) {
      likesMap.set(r.target_id, (likesMap.get(r.target_id) ?? 0) + 1);
      if (viewerId && r.profile_id === viewerId) {
        likedByMeSet.add(r.target_id);
      }
    }

    return rows.map((row) => ({
      id: row.id,
      postId: row.post_id,
      authorId: row.author_id,
      bodyMd: row.body_md,
      isAcceptedAnswer: Boolean(row.is_accepted_answer),
      likesCount: likesMap.get(row.id) ?? 0,
      likedByMe: likedByMeSet.has(row.id),
      author: authorMap.get(row.author_id),
      createdAt: row.created_at,
      deletedAt: row.deleted_at,
    }));
  }

  async listCommentsByPostId(postId: string, accessToken?: string): Promise<readonly Comment[]> {
    if (!isUuid(postId)) {
      return [];
    }
    const client = this.createUserClient(accessToken);
    let viewerId: string | null = null;
    if (accessToken) {
      const { data: userData } = await client.auth.getUser(accessToken);
      viewerId = userData.user?.id ?? null;
    }

    const { data, error } = await client
      .from('comments')
      .select('*')
      .eq('post_id', postId)
      .is('deleted_at', null)
      .order('created_at', { ascending: true });

    if (error) {
      if (isMissingRelationError(error)) return [];
      throw new Error('تعذر جلب التعليقات.');
    }

    return this.hydrateComments(client, (data ?? []) as CommentRow[], viewerId);
  }

  async createComment(
    postId: string,
    payload: CreateCommentPayload,
    accessToken?: string,
  ): Promise<Comment> {
    if (!accessToken) {
      throw new Error('يرجى تسجيل الدخول لإضافة تعليق.');
    }
    if (!isUuid(postId)) {
      throw new Error('معرّف المنشور غير صالح للتعليق في قاعدة البيانات.');
    }
    const client = this.createUserClient(accessToken);
    const { data: userData } = await client.auth.getUser(accessToken);
    const authorId = userData.user?.id;
    if (!authorId) {
      throw new Error('تعذر التحقق من جلسة المستخدم.');
    }

    const { data, error } = await client
      .from('comments')
      .insert({
        post_id: postId,
        author_id: authorId,
        body_md: payload.bodyMd,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error('تعذر حفظ التعليق.');
    }

    const hydrated = await this.hydrateComments(client, [data as CommentRow], authorId);
    return hydrated[0]!;
  }

  async deleteComment(commentId: string, accessToken?: string): Promise<boolean> {
    if (!accessToken) {
      throw new Error('غير مصرح');
    }
    if (!isUuid(commentId)) {
      return false;
    }
    const client = this.createUserClient(accessToken);
    const { count, error } = await client
      .from('comments')
      .update({ deleted_at: new Date().toISOString() }, { count: 'exact' })
      .eq('id', commentId)
      .is('deleted_at', null);

    return !error && (count ?? 0) > 0;
  }
}
