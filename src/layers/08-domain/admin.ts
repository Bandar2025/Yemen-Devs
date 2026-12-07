// ==============================================================================
// Yemen Developers Community — Domain Types: Admin RBAC, Reports & Curation
// Layer 08 Domain (Pure TypeScript, Zero External Imports)
// ==============================================================================

export type UserRole = 'user' | 'moderator' | 'admin';

export type ReportTargetType = 'post' | 'project' | 'comment' | 'profile';
export type ReportStatus = 'pending' | 'in_review' | 'resolved' | 'dismissed';

export type CuratedContentKind =
  | 'project'
  | 'discussion'
  | 'learning'
  | 'ai_update'
  | 'governorate_hub';

export type CuratedContentStatus = 'published' | 'draft' | 'archived';

export interface AdminStats {
  readonly totalUsers: number;
  readonly activeAdmins: number;
  readonly activeModerators: number;
  readonly suspendedUsers: number;
  readonly totalPosts: number;
  readonly totalProjects: number;
  readonly openReports: number;
  readonly publishedCurated: number;
  readonly auditEvents24h: number;
}

export interface AdminUser {
  readonly id: string;
  readonly username: string;
  readonly displayName: string;
  readonly email: string;
  readonly role: UserRole;
  readonly isAdmin: boolean;
  readonly isPublic: boolean;
  readonly suspendedUntil: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ContentReport {
  readonly id: string;
  readonly reporterId: string | null;
  readonly reporterUsername?: string | null;
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly targetTitle: string;
  readonly reason: string;
  readonly details: string;
  readonly status: ReportStatus;
  readonly resolvedBy: string | null;
  readonly resolutionNote: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CuratedContentItem {
  readonly id: string;
  readonly kind: CuratedContentKind;
  readonly titleAr: string;
  readonly titleEn: string;
  readonly summaryAr: string;
  readonly summaryEn: string;
  readonly category: string;
  readonly status: CuratedContentStatus;
  readonly featured: boolean;
  readonly externalUrl: string | null;
  readonly authorId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AuditLogEntry {
  readonly id: string | number;
  readonly actorId: string | null;
  readonly actorUsername?: string | null;
  readonly action: string;
  readonly targetType: string | null;
  readonly targetId: string | null;
  readonly ipHash: string | null;
  readonly metadata: Readonly<Record<string, unknown>> | null;
  readonly createdAt: string;
}

export interface AdminRoleUpdatePayload {
  readonly userId: string;
  readonly role: UserRole;
}

export interface AdminSuspendPayload {
  readonly userId: string;
  readonly durationDays: number | null;
  readonly reason?: string;
}

export interface ReportCreatePayload {
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly targetTitle: string;
  readonly reason: string;
  readonly details?: string;
}

export interface ReportResolutionPayload {
  readonly reportId: string;
  readonly status: ReportStatus;
  readonly resolutionNote?: string;
}

export interface CuratedContentPayload {
  readonly id?: string;
  readonly kind: CuratedContentKind;
  readonly titleAr: string;
  readonly titleEn: string;
  readonly summaryAr: string;
  readonly summaryEn: string;
  readonly category: string;
  readonly status: CuratedContentStatus;
  readonly featured: boolean;
  readonly externalUrl?: string | null;
}

export function resolveEffectiveRole(
  role?: UserRole | null,
  isAdminFlag?: boolean,
): UserRole {
  if (role === 'admin' || role === 'moderator' || role === 'user') {
    return role;
  }
  return isAdminFlag ? 'admin' : 'user';
}

export function isStaffRole(role?: UserRole | null, isAdminFlag?: boolean): boolean {
  const effective = resolveEffectiveRole(role, isAdminFlag);
  return effective === 'admin' || effective === 'moderator';
}

export function isAdminRole(role?: UserRole | null, isAdminFlag?: boolean): boolean {
  return resolveEffectiveRole(role, isAdminFlag) === 'admin';
}

export interface AdminGateway {
  getStats(): Promise<AdminStats>;
  listUsers(filter?: { search?: string; role?: UserRole | 'all' }): Promise<readonly AdminUser[]>;
  updateUserRole(actorId: string, targetUserId: string, role: UserRole): Promise<AdminUser>;
  suspendUser(
    actorId: string,
    targetUserId: string,
    durationDays: number | null,
    reason?: string,
  ): Promise<AdminUser>;
  listReports(filter?: { status?: ReportStatus | 'all' }): Promise<readonly ContentReport[]>;
  resolveReport(actorId: string, payload: ReportResolutionPayload): Promise<ContentReport>;
  listCuratedContent(includeDrafts?: boolean): Promise<readonly CuratedContentItem[]>;
  upsertCuratedContent(
    actorId: string,
    payload: CuratedContentPayload,
  ): Promise<CuratedContentItem>;
  deleteCuratedContent(actorId: string, contentId: string): Promise<void>;
  listAuditLogs(limit?: number): Promise<readonly AuditLogEntry[]>;
}

