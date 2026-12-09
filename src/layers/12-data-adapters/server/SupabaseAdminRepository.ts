// ==============================================================================
// Yemen Developers Community — Supabase Server Admin Repository (Layer 12 Server)
// Runs strictly on Express server using service_role after requireAdmin/requireStaff passes.
// ==============================================================================

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AdminStats,
  AdminUser,
  AuditLogEntry,
  ContentReport,
  CuratedContentItem,
  CuratedContentPayload,
  ReportCreatePayload,
  ReportResolutionPayload,
  UserRole,
} from '../../08-domain';
import { resolveEffectiveRole } from '../../08-domain';
import type {
  AdminReportsFilter,
  AdminUsersFilter,
  IAdminRepository,
} from '../../11-repository-contracts';
import type { SupabaseAdapterConfig } from './SupabaseAuthAdapter';

interface ProfileAdminRow {
  id: string;
  username: string;
  display_name: string;
  email: string;
  role?: UserRole | null;
  is_admin: boolean;
  is_public: boolean;
  suspended_until: string | null;
  created_at: string;
  updated_at: string;
}

interface ReportRow {
  id: string;
  reporter_id: string | null;
  target_type: ContentReport['targetType'];
  target_id: string;
  target_title: string;
  reason: string;
  details: string;
  status: ContentReport['status'];
  resolved_by: string | null;
  resolution_note: string | null;
  created_at: string;
  updated_at: string;
}

interface CuratedRow {
  id: string;
  kind: CuratedContentItem['kind'];
  title_ar: string;
  title_en: string;
  summary_ar: string;
  summary_en: string;
  category: string;
  status: CuratedContentItem['status'];
  featured: boolean;
  external_url: string | null;
  author_id: string | null;
  created_at: string;
  updated_at: string;
}

interface AuditRow {
  id: number | string;
  actor_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  ip_hash: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export class SupabaseAdminRepository implements IAdminRepository {
  private readonly url: string;
  private readonly anonKey?: string;
  private readonly serviceClient: SupabaseClient;

  constructor(
    config: Pick<SupabaseAdapterConfig, 'url' | 'serviceRoleKey'> & { readonly anonKey?: string },
  ) {
    this.url = config.url;
    this.anonKey = config.anonKey;
    this.serviceClient = createClient(config.url, config.serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }

  private createUserClient(accessToken: string): SupabaseClient | null {
    if (!this.anonKey) return null;
    return createClient(this.url, this.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
    });
  }

  private toAdminUser(row: ProfileAdminRow): AdminUser {
    const role = resolveEffectiveRole(row.role, row.is_admin);
    return {
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      email: row.email,
      role,
      isAdmin: role === 'admin' || Boolean(row.is_admin),
      isPublic: Boolean(row.is_public),
      suspendedUntil: row.suspended_until ?? null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private toReport(row: ReportRow): ContentReport {
    return {
      id: row.id,
      reporterId: row.reporter_id,
      targetType: row.target_type,
      targetId: row.target_id,
      targetTitle: row.target_title ?? '',
      reason: row.reason,
      details: row.details ?? '',
      status: row.status,
      resolvedBy: row.resolved_by,
      resolutionNote: row.resolution_note,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private toCuratedItem(row: CuratedRow): CuratedContentItem {
    return {
      id: row.id,
      kind: row.kind,
      titleAr: row.title_ar,
      titleEn: row.title_en,
      summaryAr: row.summary_ar,
      summaryEn: row.summary_en,
      category: row.category,
      status: row.status,
      featured: Boolean(row.featured),
      externalUrl: row.external_url,
      authorId: row.author_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async getRoleByUserId(userId: string, accessToken?: string): Promise<UserRole> {
    const readWithClient = async (client: SupabaseClient): Promise<UserRole | null> => {
      const withRole = await client
        .from('profiles')
        .select('role, is_admin, deleted_at, suspended_until')
        .eq('id', userId)
        .maybeSingle();

      if (!withRole.error && withRole.data) {
        if (withRole.data.deleted_at) return 'user';
        if (
          withRole.data.suspended_until &&
          new Date(withRole.data.suspended_until).getTime() > Date.now()
        ) {
          return 'user';
        }
        return resolveEffectiveRole(
          withRole.data.role as UserRole | undefined,
          Boolean(withRole.data.is_admin),
        );
      }

      // Graceful fallback if remote Supabase hasn't run role migration yet
      const legacy = await client
        .from('profiles')
        .select('is_admin, deleted_at')
        .eq('id', userId)
        .maybeSingle();

      if (legacy.data && !legacy.data.deleted_at) {
        return legacy.data.is_admin ? 'admin' : 'user';
      }
      return null;
    };

    const viaService = await readWithClient(this.serviceClient);
    if (viaService !== null) {
      return viaService;
    }

    if (accessToken) {
      const userClient = this.createUserClient(accessToken);
      if (userClient) {
        const viaUser = await readWithClient(userClient);
        if (viaUser !== null) {
          return viaUser;
        }
      }
    }

    return 'user';
  }

  async getStats(): Promise<AdminStats> {
    const yesterday = new Date(Date.now() - 86_400_000).toISOString();

    const [usersRes, projectsRes, reportsRes, curatedRes, auditRes] = await Promise.all([
      this.serviceClient
        .from('profiles')
        .select('id, role, is_admin, suspended_until')
        .is('deleted_at', null),
      this.serviceClient
        .from('projects')
        .select('id', { count: 'exact', head: true }),
      this.serviceClient
        .from('content_reports')
        .select('id', { count: 'exact', head: true })
        .in('status', ['pending', 'in_review']),
      this.serviceClient
        .from('curated_content')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'published'),
      this.serviceClient
        .from('audit_log')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', yesterday),
    ]);

    const rows = (usersRes.data ?? []) as Array<{
      role?: UserRole | null;
      is_admin?: boolean;
      suspended_until?: string | null;
    }>;

    let activeAdmins = 0;
    let activeModerators = 0;
    let suspendedUsers = 0;
    const nowMs = Date.now();

    for (const row of rows) {
      const role = resolveEffectiveRole(row.role, row.is_admin);
      if (role === 'admin') activeAdmins += 1;
      if (role === 'moderator') activeModerators += 1;
      if (row.suspended_until && new Date(row.suspended_until).getTime() > nowMs) {
        suspendedUsers += 1;
      }
    }

    return {
      totalUsers: rows.length,
      activeAdmins,
      activeModerators,
      suspendedUsers,
      totalPosts: 0,
      totalProjects: projectsRes.count ?? 0,
      openReports: reportsRes.count ?? 0,
      publishedCurated: curatedRes.count ?? 0,
      auditEvents24h: auditRes.count ?? 0,
    };
  }

  async listUsers(filter?: AdminUsersFilter): Promise<readonly AdminUser[]> {
    let query = this.serviceClient
      .from('profiles')
      .select(
        'id, username, display_name, email, role, is_admin, is_public, suspended_until, created_at, updated_at',
      )
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(100);

    if (filter?.role && filter.role !== 'all') {
      query = query.eq('role', filter.role);
    }
    if (filter?.search?.trim()) {
      const term = filter.search.trim().replace(/[%_,]/g, '');
      if (term) {
        query = query.or(
          `username.ilike.%${term}%,display_name.ilike.%${term}%,email.ilike.%${term}%`,
        );
      }
    }

    const { data, error } = await query;
    if (error) {
      throw new Error('تعذر جلب قائمة المستخدمين من قاعدة البيانات.');
    }

    return ((data ?? []) as ProfileAdminRow[]).map((row) => this.toAdminUser(row));
  }

  async updateUserRole(userId: string, role: UserRole): Promise<AdminUser> {
    const { data, error } = await this.serviceClient
      .from('profiles')
      .update({
        role,
        is_admin: role === 'admin',
      })
      .eq('id', userId)
      .is('deleted_at', null)
      .select(
        'id, username, display_name, email, role, is_admin, is_public, suspended_until, created_at, updated_at',
      )
      .single();

    if (error || !data) {
      throw new Error('تعذر تحديث صلاحية المستخدم.');
    }
    return this.toAdminUser(data as ProfileAdminRow);
  }

  async suspendUser(userId: string, suspendedUntil: string | null): Promise<AdminUser> {
    const { data, error } = await this.serviceClient
      .from('profiles')
      .update({ suspended_until: suspendedUntil })
      .eq('id', userId)
      .is('deleted_at', null)
      .select(
        'id, username, display_name, email, role, is_admin, is_public, suspended_until, created_at, updated_at',
      )
      .single();

    if (error || !data) {
      throw new Error('تعذر تحديث حالة إيقاف المستخدم.');
    }
    return this.toAdminUser(data as ProfileAdminRow);
  }

  async listReports(filter?: AdminReportsFilter): Promise<readonly ContentReport[]> {
    let query = this.serviceClient
      .from('content_reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (filter?.status && filter.status !== 'all') {
      query = query.eq('status', filter.status);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error('تعذر جلب قائمة البلاغات.');
    }
    return ((data ?? []) as ReportRow[]).map((row) => this.toReport(row));
  }

  async createReport(reporterId: string, payload: ReportCreatePayload): Promise<ContentReport> {
    const { data, error } = await this.serviceClient
      .from('content_reports')
      .insert({
        reporter_id: reporterId,
        target_type: payload.targetType,
        target_id: payload.targetId,
        target_title: payload.targetTitle,
        reason: payload.reason,
        details: payload.details ?? '',
        status: 'pending',
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error('تعذر إرسال البلاغ.');
    }
    return this.toReport(data as ReportRow);
  }

  async resolveReport(
    actorId: string,
    payload: ReportResolutionPayload,
  ): Promise<ContentReport> {
    const { data, error } = await this.serviceClient
      .from('content_reports')
      .update({
        status: payload.status,
        resolved_by: actorId,
        resolution_note: payload.resolutionNote ?? null,
      })
      .eq('id', payload.reportId)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error('تعذر تحديث حالة البلاغ.');
    }
    return this.toReport(data as ReportRow);
  }

  async listCuratedContent(includeDrafts = true): Promise<readonly CuratedContentItem[]> {
    let query = this.serviceClient
      .from('curated_content')
      .select('*')
      .order('featured', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(100);

    if (!includeDrafts) {
      query = query.eq('status', 'published');
    }

    const { data, error } = await query;
    if (error) {
      if (
        !includeDrafts ||
        error.code === '42P01' ||
        error.code === 'PGRST205' ||
        error.message?.includes('curated_content')
      ) {
        return [];
      }
      throw new Error('تعذر جلب المحتوى المنسق.');
    }
    return ((data ?? []) as CuratedRow[]).map((row) => this.toCuratedItem(row));
  }

  async upsertCuratedContent(
    actorId: string,
    payload: CuratedContentPayload,
  ): Promise<CuratedContentItem> {
    const rowPayload = {
      kind: payload.kind,
      title_ar: payload.titleAr,
      title_en: payload.titleEn,
      summary_ar: payload.summaryAr,
      summary_en: payload.summaryEn,
      category: payload.category,
      status: payload.status,
      featured: payload.featured,
      external_url: payload.externalUrl || null,
      author_id: actorId,
    };

    const query = payload.id
      ? this.serviceClient
          .from('curated_content')
          .update(rowPayload)
          .eq('id', payload.id)
          .select('*')
          .single()
      : this.serviceClient.from('curated_content').insert(rowPayload).select('*').single();

    const { data, error } = await query;
    if (error || !data) {
      throw new Error('تعذر حفظ المحتوى المنسق.');
    }
    return this.toCuratedItem(data as CuratedRow);
  }

  async deleteCuratedContent(contentId: string): Promise<void> {
    const { error } = await this.serviceClient
      .from('curated_content')
      .delete()
      .eq('id', contentId);
    if (error) {
      throw new Error('تعذر حذف المحتوى.');
    }
  }

  async listAuditLogs(limit = 50): Promise<readonly AuditLogEntry[]> {
    const { data, error } = await this.serviceClient
      .from('audit_log')
      .select('id, actor_id, action, target_type, target_id, ip_hash, metadata, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error('تعذر قراءة سجل التدقيق الأمني.');
    }

    return ((data ?? []) as AuditRow[]).map((row) => ({
      id: row.id,
      actorId: row.actor_id,
      action: row.action,
      targetType: row.target_type,
      targetId: row.target_id,
      ipHash: row.ip_hash,
      metadata: row.metadata,
      createdAt: row.created_at,
    }));
  }
}
