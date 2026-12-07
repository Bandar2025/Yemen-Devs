// ==============================================================================
// Yemen Developers Community — Server In-Memory Demo Admin Repository (Layer 12 Server)
// Powers /api/admin/* cleanly in Demo mode without requiring Supabase credentials.
// ==============================================================================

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
import type {
  AdminReportsFilter,
  AdminUsersFilter,
  IAdminRepository,
} from '../../11-repository-contracts';
import { DEMO_COMMUNITY_SNAPSHOT } from '../demoSeedData';
import type { InMemoryDemoAuthAdapter } from './InMemoryDemoAuthAdapter';

export class InMemoryDemoAdminRepository implements IAdminRepository {
  private readonly users = new Map<string, AdminUser>();
  private readonly reports: ContentReport[] = [];
  private readonly curated: CuratedContentItem[] = [];
  private readonly demoAuth?: InMemoryDemoAuthAdapter;

  constructor(demoAuth?: InMemoryDemoAuthAdapter) {
    this.demoAuth = demoAuth;
    const now = '2026-12-01T10:00:00.000Z';

    this.users.set('demo-user-1', {
      id: 'demo-user-1',
      username: 'yemeni_dev',
      displayName: 'مهندس يمني تجريبي',
      email: 'demo@yemendevs.org',
      role: 'admin',
      isAdmin: true,
      isPublic: true,
      suspendedUntil: null,
      createdAt: now,
      updatedAt: now,
    });

    this.users.set('demo-private-user', {
      id: 'demo-private-user',
      username: 'private_dev',
      displayName: 'مطور بملف خاص',
      email: 'private@yemendevs.org',
      role: 'user',
      isAdmin: false,
      isPublic: false,
      suspendedUntil: null,
      createdAt: now,
      updatedAt: now,
    });

    DEMO_COMMUNITY_SNAPSHOT.members.forEach((member, idx) => {
      if (!this.users.has(member.id)) {
        const role: UserRole = idx === 1 ? 'moderator' : 'user';
        this.users.set(member.id, {
          id: member.id,
          username: member.handle,
          displayName: member.nameAr,
          email: `${member.handle}@yemendevs.org`,
          role,
          isAdmin: false,
          isPublic: true,
          suspendedUntil: null,
          createdAt: now,
          updatedAt: now,
        });
      }
    });

    this.reports.push(
      {
        id: 'rep-seed-1',
        reporterId: 'member-demo-3',
        reporterUsername: 'ammar_aden',
        targetType: 'post',
        targetId: 'post-demo-2',
        targetTitle: 'نقاش حول تسعير استضافة المشاريع الصغيرة بالدولار والريال',
        reason: 'محتوى تجاري متكرر في غير القسم المناسب',
        details: 'يرجى مراجعة الروابط التسويقية المرفقة في التعليقات الأخيرة.',
        status: 'pending',
        resolvedBy: null,
        resolutionNote: null,
        createdAt: new Date(Date.now() - 45 * 60_000).toISOString(),
        updatedAt: new Date(Date.now() - 45 * 60_000).toISOString(),
      },
      {
        id: 'rep-seed-2',
        reporterId: 'member-demo-4',
        reporterUsername: 'sarah_taiz',
        targetType: 'project',
        targetId: 'proj-demo-3',
        targetTitle: 'بوابة الفوترة المحلية مفتوحة المصدر',
        reason: 'رابط المستودع لا يعمل ويحتاج تحديثاً',
        details: 'الرابط يشير إلى فرع محذوف على GitHub.',
        status: 'in_review',
        resolvedBy: null,
        resolutionNote: null,
        createdAt: new Date(Date.now() - 3 * 3_600_000).toISOString(),
        updatedAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
      },
    );

    this.curated.push(
      {
        id: 'curated-seed-1',
        kind: 'governorate_hub',
        titleAr: 'تجمع مطوري صنعاء للأنظمة الموزعة',
        titleEn: 'Sanaa Distributed Systems Chapter',
        summaryAr:
          'جلسات أسبوعية لمناقشة هندسة الخوادم عالية الاعتمادية، قواعد بيانات PostgreSQL، وتطبيقات العمل دون اتصال للشبكات المتقطعة.',
        summaryEn:
          'Weekly architecture sessions covering resilient backends, PostgreSQL RLS, and offline-first applications.',
        category: 'community',
        status: 'published',
        featured: true,
        externalUrl: null,
        authorId: 'demo-user-1',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'curated-seed-2',
        kind: 'governorate_hub',
        titleAr: 'ملتقى عدن للتقنيات السحابية والواجهات',
        titleEn: 'Aden Cloud & Frontend Guild',
        summaryAr:
          'مبادرة تقنية تركز على تحسين أداء تطبيقات الويب وتطوير بوابات الدفع المحلية بمعايير أمان حديثة.',
        summaryEn:
          'Coastal engineering guild focused on web performance and modern payment architecture for Yemeni startups.',
        category: 'frontend',
        status: 'published',
        featured: true,
        externalUrl: null,
        authorId: 'demo-user-1',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'curated-seed-3',
        kind: 'learning',
        titleAr: 'المسار التطبيقي لأمان Supabase و PostgreSQL RLS',
        titleEn: 'Practical Supabase & PostgreSQL RLS Track',
        summaryAr:
          'دليل عربي متكامل لبناء سياسات عزل البيانات على مستوى الصفوف ومنع تصعيد الصلاحيات في تطبيقات SaaS.',
        summaryEn:
          'Hands-on Arabic engineering track for row-level security policies and RBAC protection.',
        category: 'security',
        status: 'published',
        featured: true,
        externalUrl: null,
        authorId: 'demo-user-1',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'curated-seed-4',
        kind: 'ai_update',
        titleAr: 'معيار تقييم النماذج اللغوية في البرمجة باللغة العربية',
        titleEn: 'Arabic Code & Documentation LLM Benchmark',
        summaryAr:
          'دراسة تطبيقية لقياس دقة نماذج الذكاء الاصطناعي في توليد وثائق API عربية ومراجعة أمان استعلامات SQL.',
        summaryEn:
          'Benchmark evaluating LLM accuracy on Arabic API documentation and SQL RLS policy reviews.',
        category: 'ai',
        status: 'published',
        featured: false,
        externalUrl: null,
        authorId: 'demo-user-1',
        createdAt: now,
        updatedAt: now,
      },
    );
  }

  async getRoleByUserId(userId: string): Promise<UserRole> {
    const existing = this.users.get(userId);
    if (existing) {
      if (
        existing.suspendedUntil &&
        new Date(existing.suspendedUntil).getTime() > Date.now()
      ) {
        return 'user';
      }
      return existing.role;
    }
    if (this.demoAuth) {
      const profile = await this.demoAuth.getById(userId);
      if (profile?.isAdmin) return 'admin';
    }
    return 'user';
  }

  async getStats(): Promise<AdminStats> {
    const allUsers = [...this.users.values()];
    const nowMs = Date.now();
    return {
      totalUsers: allUsers.length,
      activeAdmins: allUsers.filter((u) => u.role === 'admin').length,
      activeModerators: allUsers.filter((u) => u.role === 'moderator').length,
      suspendedUsers: allUsers.filter(
        (u) => u.suspendedUntil && new Date(u.suspendedUntil).getTime() > nowMs,
      ).length,
      totalPosts: DEMO_COMMUNITY_SNAPSHOT.posts.length,
      totalProjects: DEMO_COMMUNITY_SNAPSHOT.projects.length,
      openReports: this.reports.filter(
        (r) => r.status === 'pending' || r.status === 'in_review',
      ).length,
      publishedCurated: this.curated.filter((c) => c.status === 'published').length,
      auditEvents24h: this.demoAuth ? this.demoAuth.auditEvents.length + 2 : 2,
    };
  }

  async listUsers(filter?: AdminUsersFilter): Promise<readonly AdminUser[]> {
    const q = filter?.search?.trim().toLowerCase() ?? '';
    return [...this.users.values()].filter((user) => {
      if (filter?.role && filter.role !== 'all' && user.role !== filter.role) {
        return false;
      }
      if (!q) return true;
      return (
        user.username.toLowerCase().includes(q) ||
        user.displayName.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q)
      );
    });
  }

  async updateUserRole(userId: string, role: UserRole): Promise<AdminUser> {
    const existing = this.users.get(userId);
    if (!existing) {
      throw new Error('المستخدم غير موجود.');
    }
    const updated: AdminUser = {
      ...existing,
      role,
      isAdmin: role === 'admin',
      updatedAt: new Date().toISOString(),
    };
    this.users.set(userId, updated);
    return updated;
  }

  async suspendUser(userId: string, suspendedUntil: string | null): Promise<AdminUser> {
    const existing = this.users.get(userId);
    if (!existing) {
      throw new Error('المستخدم غير موجود.');
    }
    const updated: AdminUser = {
      ...existing,
      suspendedUntil,
      updatedAt: new Date().toISOString(),
    };
    this.users.set(userId, updated);
    return updated;
  }

  async listReports(filter?: AdminReportsFilter): Promise<readonly ContentReport[]> {
    return this.reports.filter((rep) => {
      if (filter?.status && filter.status !== 'all') {
        return rep.status === filter.status;
      }
      return true;
    });
  }

  async createReport(reporterId: string, payload: ReportCreatePayload): Promise<ContentReport> {
    const now = new Date().toISOString();
    const reporter = this.users.get(reporterId);
    const item: ContentReport = {
      id: `rep-${Date.now()}`,
      reporterId,
      reporterUsername: reporter?.username ?? null,
      targetType: payload.targetType,
      targetId: payload.targetId,
      targetTitle: payload.targetTitle,
      reason: payload.reason,
      details: payload.details ?? '',
      status: 'pending',
      resolvedBy: null,
      resolutionNote: null,
      createdAt: now,
      updatedAt: now,
    };
    this.reports.unshift(item);
    return item;
  }

  async resolveReport(
    actorId: string,
    payload: ReportResolutionPayload,
  ): Promise<ContentReport> {
    const idx = this.reports.findIndex((r) => r.id === payload.reportId);
    if (idx < 0) {
      throw new Error('البلاغ غير موجود.');
    }
    const updated: ContentReport = {
      ...this.reports[idx],
      status: payload.status,
      resolvedBy: actorId,
      resolutionNote: payload.resolutionNote ?? null,
      updatedAt: new Date().toISOString(),
    };
    this.reports[idx] = updated;
    return updated;
  }

  async listCuratedContent(includeDrafts = true): Promise<readonly CuratedContentItem[]> {
    return this.curated.filter((item) => includeDrafts || item.status === 'published');
  }

  async upsertCuratedContent(
    actorId: string,
    payload: CuratedContentPayload,
  ): Promise<CuratedContentItem> {
    const now = new Date().toISOString();
    if (payload.id) {
      const idx = this.curated.findIndex((c) => c.id === payload.id);
      if (idx >= 0) {
        const updated: CuratedContentItem = {
          ...this.curated[idx],
          ...payload,
          id: payload.id,
          externalUrl: payload.externalUrl ?? null,
          updatedAt: now,
        };
        this.curated[idx] = updated;
        return updated;
      }
    }
    const created: CuratedContentItem = {
      id: `curated-${Date.now()}`,
      kind: payload.kind,
      titleAr: payload.titleAr,
      titleEn: payload.titleEn,
      summaryAr: payload.summaryAr,
      summaryEn: payload.summaryEn,
      category: payload.category,
      status: payload.status,
      featured: payload.featured,
      externalUrl: payload.externalUrl ?? null,
      authorId: actorId,
      createdAt: now,
      updatedAt: now,
    };
    this.curated.unshift(created);
    return created;
  }

  async deleteCuratedContent(contentId: string): Promise<void> {
    const idx = this.curated.findIndex((c) => c.id === contentId);
    if (idx >= 0) {
      this.curated.splice(idx, 1);
    }
  }

  async listAuditLogs(limit = 50): Promise<readonly AuditLogEntry[]> {
    const base: AuditLogEntry[] = [
      {
        id: 'audit-seed-1',
        actorId: 'demo-user-1',
        actorUsername: 'yemeni_dev',
        action: 'admin.policy.rls_verified',
        targetType: 'system',
        targetId: 'profiles',
        ipHash: 'seeded_local_hash',
        metadata: { scope: 'D1' },
        createdAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
      },
    ];

    const dynamicLogs: AuditLogEntry[] = (this.demoAuth?.auditEvents ?? [])
      .slice()
      .reverse()
      .map((ev, index) => ({
        id: `audit-live-${index + 1}`,
        actorId: ev.actorId ?? null,
        actorUsername: ev.actorId ? this.users.get(ev.actorId)?.username ?? null : null,
        action: ev.action,
        targetType: ev.targetType ?? null,
        targetId: ev.targetId ?? null,
        ipHash: ev.ipHash ?? null,
        metadata: ev.metadata ?? null,
        createdAt: new Date().toISOString(),
      }));

    return [...dynamicLogs, ...base].slice(0, limit);
  }
}
