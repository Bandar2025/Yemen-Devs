// ==============================================================================
// Yemen Developers Community — Repository Contract: Admin & Governance (Layer 11)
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
  ReportStatus,
  UserRole,
} from '../08-domain';

export interface AdminUsersFilter {
  readonly search?: string;
  readonly role?: UserRole | 'all';
}

export interface AdminReportsFilter {
  readonly status?: ReportStatus | 'all';
}

export interface IAdminRepository {
  getRoleByUserId(userId: string, accessToken?: string): Promise<UserRole>;
  getStats(): Promise<AdminStats>;
  listUsers(filter?: AdminUsersFilter): Promise<readonly AdminUser[]>;
  updateUserRole(userId: string, role: UserRole): Promise<AdminUser>;
  suspendUser(userId: string, suspendedUntil: string | null): Promise<AdminUser>;
  listReports(filter?: AdminReportsFilter): Promise<readonly ContentReport[]>;
  createReport(reporterId: string, payload: ReportCreatePayload): Promise<ContentReport>;
  resolveReport(actorId: string, payload: ReportResolutionPayload): Promise<ContentReport>;
  listCuratedContent(includeDrafts?: boolean): Promise<readonly CuratedContentItem[]>;
  upsertCuratedContent(
    actorId: string,
    payload: CuratedContentPayload,
  ): Promise<CuratedContentItem>;
  deleteCuratedContent(contentId: string): Promise<void>;
  listAuditLogs(limit?: number): Promise<readonly AuditLogEntry[]>;
}
