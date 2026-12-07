// ==============================================================================
// Yemen Developers Community — Admin & Governance Use Cases (Layer 07)
// Pure application orchestration with RBAC business rules & audit logging.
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
} from '../08-domain';
import {
  adminRoleUpdateSchema,
  adminSuspendSchema,
  curatedContentSchema,
  reportCreateSchema,
  reportResolutionSchema,
} from '../10-validation';
import type {
  AdminReportsFilter,
  AdminUsersFilter,
  IAdminRepository,
  IAuditLoggerContract,
} from '../11-repository-contracts';

export interface AdminUseCasesDeps {
  readonly repository: IAdminRepository;
  readonly auditLogger?: IAuditLoggerContract;
}

export class AdminUseCases {
  private readonly repo: IAdminRepository;
  private readonly auditLogger?: IAuditLoggerContract;

  constructor(deps: AdminUseCasesDeps) {
    this.repo = deps.repository;
    this.auditLogger = deps.auditLogger;
  }

  async getStats(): Promise<AdminStats> {
    return this.repo.getStats();
  }

  async listUsers(filter?: AdminUsersFilter): Promise<readonly AdminUser[]> {
    return this.repo.listUsers(filter);
  }

  async updateUserRole(
    actorId: string,
    targetUserId: string,
    role: UserRole,
    meta?: { ipHash?: string; userAgent?: string },
  ): Promise<AdminUser> {
    const parsed = adminRoleUpdateSchema.safeParse({ userId: targetUserId, role });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'بيانات تعديل الصلاحية غير صالحة');
    }

    if (actorId === parsed.data.userId && parsed.data.role !== 'admin') {
      throw new Error('لا يمكنك سحب صلاحية المدير من حسابك الحالي لحماية النظام من الإغلاق.');
    }

    const updated = await this.repo.updateUserRole(parsed.data.userId, parsed.data.role);
    await this.auditLogger?.recordEvent({
      actorId,
      action: 'admin.role.update',
      targetType: 'profile',
      targetId: parsed.data.userId,
      ipHash: meta?.ipHash,
      userAgent: meta?.userAgent,
      metadata: { role: parsed.data.role },
    });
    return updated;
  }

  async suspendUser(
    actorId: string,
    targetUserId: string,
    durationDays: number | null,
    reason?: string,
    meta?: { ipHash?: string; userAgent?: string },
  ): Promise<AdminUser> {
    const parsed = adminSuspendSchema.safeParse({
      userId: targetUserId,
      durationDays,
      reason,
    });
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'بيانات الإيقاف غير صالحة');
    }

    if (actorId === parsed.data.userId && parsed.data.durationDays !== null) {
      throw new Error('لا يمكنك حظر أو إيقاف حسابك الحالي.');
    }

    const suspendedUntil =
      parsed.data.durationDays !== null
        ? new Date(Date.now() + parsed.data.durationDays * 86_400_000).toISOString()
        : null;

    const updated = await this.repo.suspendUser(parsed.data.userId, suspendedUntil);
    await this.auditLogger?.recordEvent({
      actorId,
      action: suspendedUntil ? 'admin.user.suspend' : 'admin.user.unsuspend',
      targetType: 'profile',
      targetId: parsed.data.userId,
      ipHash: meta?.ipHash,
      userAgent: meta?.userAgent,
      metadata: {
        durationDays: parsed.data.durationDays,
        reason: parsed.data.reason ?? null,
      },
    });
    return updated;
  }

  async listReports(filter?: AdminReportsFilter): Promise<readonly ContentReport[]> {
    return this.repo.listReports(filter);
  }

  async submitReport(
    reporterId: string,
    payload: ReportCreatePayload,
    meta?: { ipHash?: string; userAgent?: string },
  ): Promise<ContentReport> {
    const parsed = reportCreateSchema.safeParse(payload);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'بيانات البلاغ غير مكتملة');
    }

    const created = await this.repo.createReport(reporterId, parsed.data);
    await this.auditLogger?.recordEvent({
      actorId: reporterId,
      action: 'report.create',
      targetType: parsed.data.targetType,
      targetId: parsed.data.targetId,
      ipHash: meta?.ipHash,
      userAgent: meta?.userAgent,
      metadata: { reason: parsed.data.reason },
    });
    return created;
  }

  async resolveReport(
    actorId: string,
    payload: ReportResolutionPayload,
    meta?: { ipHash?: string; userAgent?: string },
  ): Promise<ContentReport> {
    const parsed = reportResolutionSchema.safeParse(payload);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'بيانات معالجة البلاغ غير صالحة');
    }

    const resolved = await this.repo.resolveReport(actorId, parsed.data);
    await this.auditLogger?.recordEvent({
      actorId,
      action: 'report.resolve',
      targetType: 'content_report',
      targetId: parsed.data.reportId,
      ipHash: meta?.ipHash,
      userAgent: meta?.userAgent,
      metadata: { status: parsed.data.status },
    });
    return resolved;
  }

  async listCuratedContent(includeDrafts = true): Promise<readonly CuratedContentItem[]> {
    return this.repo.listCuratedContent(includeDrafts);
  }

  async upsertCuratedContent(
    actorId: string,
    payload: CuratedContentPayload,
    meta?: { ipHash?: string; userAgent?: string },
  ): Promise<CuratedContentItem> {
    const parsed = curatedContentSchema.safeParse(payload);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'بيانات المحتوى المنسق غير صالحة');
    }

    const saved = await this.repo.upsertCuratedContent(actorId, parsed.data);
    await this.auditLogger?.recordEvent({
      actorId,
      action: 'content.upsert',
      targetType: 'curated_content',
      targetId: saved.id,
      ipHash: meta?.ipHash,
      userAgent: meta?.userAgent,
      metadata: { kind: saved.kind, status: saved.status },
    });
    return saved;
  }

  async deleteCuratedContent(
    actorId: string,
    contentId: string,
    meta?: { ipHash?: string; userAgent?: string },
  ): Promise<void> {
    if (!contentId.trim()) {
      throw new Error('معرف المحتوى مطلوب');
    }
    await this.repo.deleteCuratedContent(contentId.trim());
    await this.auditLogger?.recordEvent({
      actorId,
      action: 'content.delete',
      targetType: 'curated_content',
      targetId: contentId.trim(),
      ipHash: meta?.ipHash,
      userAgent: meta?.userAgent,
    });
  }

  async listAuditLogs(limit = 50): Promise<readonly AuditLogEntry[]> {
    const safeLimit = Math.max(1, Math.min(200, Math.floor(limit)));
    return this.repo.listAuditLogs(safeLimit);
  }
}
