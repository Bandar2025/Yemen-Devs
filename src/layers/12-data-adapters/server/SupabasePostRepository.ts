// ==============================================================================
// Yemen Developers Community — Supabase Forum Post Repository (Layer 12 Server)
// Executes all reads/writes with the caller's JWT so PostgreSQL RLS is enforced.
// ==============================================================================

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  CreatePostPayload,
  DbPostStatus,
  DbPostType,
  PaginatedPostsResult,
  Post,
  PostAuthorSummary,
  PostListQuery,
  QuestionStatus,
  UpdatePostPayload,
} from '../../08-domain';
import type { IPostContract } from '../../11-repository-contracts';
import type { SupabaseAdapterConfig } from './SupabaseAuthAdapter';

interface PostRow {
  id: string;
  author_id: string;
  type: DbPostType;
  title: string;
  body_md: string;
  status: DbPostStatus;
  environment_stack: string | null;
  question_status: QuestionStatus | null;
  discussion_stance: string | null;
  category_ar: string | null;
  category_en: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface ProfileLookupRow {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
  role: string | null;
}

interface TagJoinRow {
  post_id: string;
  tags: { name: string; slug: string } | { name: string; slug: string }[] | null;
}

interface ReactionSummaryRow {
  target_id: string;
  profile_id: string;
  kind: 'like' | 'bookmark';
}

interface CommentCountRow {
  post_id: string;
}

function isMissingRelationError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    Boolean(error.message?.includes('Could not find the table'))
  );
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

function toTagSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^#/, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9\u0600-\u06ff-]/g, '');
}

export class SupabasePostRepository implements IPostContract {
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

  private async resolveCurrentUserId(
    client: SupabaseClient,
    accessToken?: string,
  ): Promise<string | null> {
    if (!accessToken) return null;
    const { data } = await client.auth.getUser(accessToken);
    return data.user?.id ?? null;
  }

  private async hydratePosts(
    client: SupabaseClient,
    rows: readonly PostRow[],
    viewerId: string | null,
  ): Promise<readonly Post[]> {
    if (rows.length === 0) return [];

    const postIds = rows.map((r) => r.id);
    const authorIds = Array.from(new Set(rows.map((r) => r.author_id)));

    const [profilesRes, postTagsRes, reactionsRes, commentsRes] = await Promise.all([
      client
        .from('profiles')
        .select('id,display_name,username,avatar_url,role')
        .in('id', authorIds),
      client
        .from('post_tags')
        .select('post_id,tags(name,slug)')
        .in('post_id', postIds),
      client
        .from('reactions')
        .select('target_id,profile_id,kind')
        .eq('target_type', 'post')
        .in('target_id', postIds),
      client
        .from('comments')
        .select('post_id')
        .is('deleted_at', null)
        .in('post_id', postIds),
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

    const tagsMap = new Map<string, string[]>();
    for (const row of (postTagsRes.data ?? []) as unknown as TagJoinRow[]) {
      const list = tagsMap.get(row.post_id) ?? [];
      const tagEntries = Array.isArray(row.tags) ? row.tags : row.tags ? [row.tags] : [];
      for (const t of tagEntries) {
        if (t?.name && !list.includes(t.name)) {
          list.push(t.name);
        }
      }
      tagsMap.set(row.post_id, list);
    }

    const likesMap = new Map<string, number>();
    const likedByMeSet = new Set<string>();
    const bookmarkedByMeSet = new Set<string>();

    for (const r of (reactionsRes.data ?? []) as ReactionSummaryRow[]) {
      if (r.kind === 'like') {
        likesMap.set(r.target_id, (likesMap.get(r.target_id) ?? 0) + 1);
        if (viewerId && r.profile_id === viewerId) {
          likedByMeSet.add(r.target_id);
        }
      } else if (r.kind === 'bookmark' && viewerId && r.profile_id === viewerId) {
        bookmarkedByMeSet.add(r.target_id);
      }
    }

    const commentsCountMap = new Map<string, number>();
    for (const c of (commentsRes.data ?? []) as CommentCountRow[]) {
      commentsCountMap.set(c.post_id, (commentsCountMap.get(c.post_id) ?? 0) + 1);
    }

    return rows.map((row) => ({
      id: row.id,
      authorId: row.author_id,
      type: row.type,
      title: row.title,
      bodyMd: row.body_md,
      status: row.status,
      tags: tagsMap.get(row.id) ?? [],
      likesCount: likesMap.get(row.id) ?? 0,
      commentsCount: commentsCountMap.get(row.id) ?? 0,
      likedByMe: likedByMeSet.has(row.id),
      bookmarkedByMe: bookmarkedByMeSet.has(row.id),
      environmentStack: row.environment_stack ?? undefined,
      questionStatus: row.question_status ?? undefined,
      discussionStance: row.discussion_stance ?? undefined,
      categoryAr: row.category_ar ?? 'مشاركة مجتمعية',
      categoryEn: row.category_en ?? 'Community Post',
      author: authorMap.get(row.author_id),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      deletedAt: row.deleted_at,
    }));
  }

  async listPosts(query: PostListQuery = {}, accessToken?: string): Promise<PaginatedPostsResult> {
    const limit = Math.min(Math.max(query.limit ?? 10, 1), 50);
    const offset = Math.max(query.offset ?? 0, 0);
    const client = this.createUserClient(accessToken);
    const viewerId = await this.resolveCurrentUserId(client, accessToken);

    let taggedPostIds: string[] | null = null;
    if (query.tag?.trim()) {
      const slug = toTagSlug(query.tag);
      if (!slug) {
        return { items: [], total: 0, hasMore: false, nextOffset: offset };
      }
      const { data: tagRows, error: tagErr } = await client
        .from('tags')
        .select('id')
        .eq('slug', slug);
      if (tagErr) {
        if (isMissingRelationError(tagErr)) {
          return { items: [], total: 0, hasMore: false, nextOffset: offset };
        }
        throw new Error('تعذر تصفية المنشورات حسب الوسم.');
      }
      const tagIds = ((tagRows ?? []) as Array<{ id: string }>).map((t) => t.id);
      if (tagIds.length === 0) {
        return { items: [], total: 0, hasMore: false, nextOffset: offset };
      }
      const { data: postTagRows } = await client
        .from('post_tags')
        .select('post_id')
        .in('tag_id', tagIds);
      taggedPostIds = Array.from(
        new Set(((postTagRows ?? []) as Array<{ post_id: string }>).map((pt) => pt.post_id)),
      );
      if (taggedPostIds.length === 0) {
        return { items: [], total: 0, hasMore: false, nextOffset: offset };
      }
    }

    let builder = client
      .from('posts')
      .select('*', { count: 'exact' })
      .is('deleted_at', null)
      .eq('status', 'published');

    if (taggedPostIds) {
      builder = builder.in('id', taggedPostIds);
    }

    if (query.type) {
      builder = builder.eq('type', query.type);
    }

    if (query.search?.trim()) {
      const safeTerm = query.search.trim().replace(/[,()%_*."\\]/g, ' ').trim();
      if (safeTerm) {
        builder = builder.or(`title.ilike.%${safeTerm}%,body_md.ilike.%${safeTerm}%`);
      }
    }

    const { data, count, error } = await builder
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      if (isMissingRelationError(error)) {
        return { items: [], total: 0, hasMore: false, nextOffset: offset };
      }
      throw new Error('تعذر جلب المنشورات من قاعدة البيانات.');
    }

    const rows = (data ?? []) as PostRow[];
    let items = await this.hydratePosts(client, rows, viewerId);

    if (query.tab === 'active') {
      items = [...items].sort(
        (a, b) => (b.likesCount + b.commentsCount * 2) - (a.likesCount + a.commentsCount * 2),
      );
    }

    const total = count ?? items.length;
    const nextOffset = offset + rows.length;
    const hasMore = nextOffset < total;

    return {
      items,
      total,
      hasMore,
      nextOffset,
    };
  }

  async searchPosts(query: string, limit = 8, accessToken?: string): Promise<readonly Post[]> {
    const safeTerm = query.trim().replace(/[,()%_*."\\]/g, ' ').trim();
    if (!safeTerm) return [];

    const safeLimit = Math.min(Math.max(limit, 1), 20);
    const client = this.createUserClient(accessToken);
    const viewerId = await this.resolveCurrentUserId(client, accessToken);

    const { data, error } = await client
      .from('posts')
      .select('*')
      .is('deleted_at', null)
      .eq('status', 'published')
      .or(`title.ilike.%${safeTerm}%,body_md.ilike.%${safeTerm}%`)
      .order('created_at', { ascending: false })
      .limit(safeLimit);

    if (error) {
      if (isMissingRelationError(error)) {
        return [];
      }
      throw new Error('تعذر البحث في المنشورات.');
    }

    return this.hydratePosts(client, (data ?? []) as PostRow[], viewerId);
  }

  async getPostById(id: string, accessToken?: string): Promise<Post | null> {
    if (!isUuid(id)) return null;
    const client = this.createUserClient(accessToken);
    const viewerId = await this.resolveCurrentUserId(client, accessToken);
    const { data, error } = await client
      .from('posts')
      .select('*')
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle();

    if (error || !data) return null;
    const hydrated = await this.hydratePosts(client, [data as PostRow], viewerId);
    return hydrated[0] ?? null;
  }

  private async syncTagsForPost(
    client: SupabaseClient,
    postId: string,
    rawTags: readonly string[],
  ): Promise<void> {
    const cleanTags = Array.from(
      new Map(
        rawTags
          .map((t) => t.replace(/^#/, '').trim())
          .filter((t) => t.length >= 2)
          .slice(0, 6)
          .map((name) => [toTagSlug(name), name]),
      ).entries(),
    ).filter(([slug]) => slug.length >= 2);

    if (cleanTags.length === 0) return;

    const tagRows = cleanTags.map(([slug, name]) => ({ name, slug }));
    await client.from('tags').upsert(tagRows, { onConflict: 'slug', ignoreDuplicates: true });

    const { data: resolvedTags } = await client
      .from('tags')
      .select('id,slug')
      .in(
        'slug',
        cleanTags.map(([slug]) => slug),
      );

    const tagIds = ((resolvedTags ?? []) as Array<{ id: string }>).map((t) => ({
      post_id: postId,
      tag_id: t.id,
    }));

    if (tagIds.length > 0) {
      await client
        .from('post_tags')
        .upsert(tagIds, { onConflict: 'post_id,tag_id', ignoreDuplicates: true });
    }
  }

  async createPost(payload: CreatePostPayload, accessToken?: string): Promise<Post> {
    if (!accessToken) {
      throw new Error('يرجى تسجيل الدخول للنشر في المنتدى.');
    }
    const client = this.createUserClient(accessToken);
    const authorId = await this.resolveCurrentUserId(client, accessToken);
    if (!authorId) {
      throw new Error('تعذر التحقق من جلسة المستخدم.');
    }

    const defaultCategories: Record<DbPostType, { ar: string; en: string }> = {
      idea: { ar: 'مشاركة مجتمعية', en: 'Community Post' },
      discussion: { ar: 'نقاش مفتوح', en: 'Discussion' },
      question: { ar: 'سؤال تقني', en: 'Tech Question' },
      problem: { ar: 'مشكلة برمجية', en: 'Troubleshooting' },
    };

    const { data, error } = await client
      .from('posts')
      .insert({
        author_id: authorId,
        type: payload.type,
        title: payload.title,
        body_md: payload.bodyMd,
        status: payload.status ?? 'published',
        environment_stack: payload.environmentStack ?? null,
        question_status:
          payload.type === 'question' || payload.type === 'problem' ? 'open' : null,
        discussion_stance: payload.discussionStance ?? null,
        category_ar: payload.categoryAr ?? defaultCategories[payload.type].ar,
        category_en: payload.categoryEn ?? defaultCategories[payload.type].en,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error('تعذر حفظ المنشور في قاعدة البيانات.');
    }

    const createdRow = data as PostRow;
    if (payload.tags && payload.tags.length > 0) {
      await this.syncTagsForPost(client, createdRow.id, payload.tags);
    }

    const hydrated = await this.hydratePosts(client, [createdRow], authorId);
    return hydrated[0]!;
  }

  async updatePost(id: string, payload: UpdatePostPayload, accessToken?: string): Promise<Post> {
    if (!accessToken) {
      throw new Error('غير مصرح');
    }
    if (!isUuid(id)) {
      throw new Error('معرّف المنشور غير صالح.');
    }
    const client = this.createUserClient(accessToken);
    const viewerId = await this.resolveCurrentUserId(client, accessToken);
    if (!viewerId) {
      throw new Error('غير مصرح');
    }

    const patch: Record<string, unknown> = {};
    if (payload.title !== undefined) patch.title = payload.title;
    if (payload.bodyMd !== undefined) patch.body_md = payload.bodyMd;
    if (payload.status !== undefined) patch.status = payload.status;
    if (payload.questionStatus !== undefined) patch.question_status = payload.questionStatus;
    if (payload.environmentStack !== undefined) patch.environment_stack = payload.environmentStack;

    const { data, error } = await client
      .from('posts')
      .update(patch)
      .eq('id', id)
      .is('deleted_at', null)
      .select('*')
      .maybeSingle();

    if (error || !data) {
      throw new Error('تعذر تعديل المنشور أو أنك لا تملك صلاحية التعديل.');
    }

    if (payload.tags) {
      await client.from('post_tags').delete().eq('post_id', id);
      await this.syncTagsForPost(client, id, payload.tags);
    }

    const hydrated = await this.hydratePosts(client, [data as PostRow], viewerId);
    return hydrated[0]!;
  }

  async deletePost(id: string, accessToken?: string): Promise<boolean> {
    if (!accessToken) {
      throw new Error('غير مصرح');
    }
    if (!isUuid(id)) {
      return false;
    }
    const client = this.createUserClient(accessToken);
    const { count, error } = await client
      .from('posts')
      .update({ deleted_at: new Date().toISOString() }, { count: 'exact' })
      .eq('id', id)
      .is('deleted_at', null);

    return !error && (count ?? 0) > 0;
  }
}
