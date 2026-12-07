// ==============================================================================
// Yemen Developers Community — Browser HTTP Admin Adapter (Layer 12 Client)
// Talks strictly to Express BFF /api/admin/* endpoints with HttpOnly cookies.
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
import type {
  AdminReportsFilter,
  AdminUsersFilter,
  IAdminRepository,
} from '../11-repository-contracts';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const body = (await res.json().catch(() => null)) as
    | { ok?: boolean; data?: T; error?: string }
    | null;

  if (!res.ok || !body?.ok) {
    throw new Error(body?.error || `HTTP ${res.status}`);
  }
  return body.data as T;
}

export class ClientAdminAdapter implements IAdminRepository {
  async getRoleByUserId(_userId: string): Promise<UserRole> {
    const me = await requestJson<{ role?: UserRole; isAdmin?: boolean }>('/api/auth/me');
    if (me.role) return me.role;
    return me.isAdmin ? 'admin' : 'user';
  }

  async getStats(): Promise<AdminStats> {
    return requestJson<AdminStats>('/api/admin/overview');
  }

  async listUsers(filter?: AdminUsersFilter): Promise<readonly AdminUser[]> {
    const params = new URLSearchParams();
    if (filter?.search?.trim()) params.set('search', filter.search.trim());
    if (filter?.role && filter.role !== 'all') params.set('role', filter.role);
    const qs = params.toString();
    return requestJson<readonly AdminUser[]>(`/api/admin/users${qs ? `?${qs}` : ''}`);
  }

  async updateUserRole(userId: string, role: UserRole): Promise<AdminUser> {
    return requestJson<AdminUser>(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  }

  async suspendUser(userId: string, suspendedUntil: string | null): Promise<AdminUser> {
    const durationDays =
      suspendedUntil === null
        ? null
        : Math.max(
            1,
            Math.round((new Date(suspendedUntil).getTime() - Date.now()) / 86_400_000),
          );
    return requestJson<AdminUser>(`/api/admin/users/${encodeURIComponent(userId)}/suspend`, {
      method: 'PATCH',
      body: JSON.stringify({ durationDays }),
    });
  }

  async listReports(filter?: AdminReportsFilter): Promise<readonly ContentReport[]> {
    const params = new URLSearchParams();
    if (filter?.status && filter.status !== 'all') params.set('status', filter.status);
    const qs = params.toString();
    return requestJson<readonly ContentReport[]>(`/api/admin/reports${qs ? `?${qs}` : ''}`);
  }

  async createReport(_reporterId: string, payload: ReportCreatePayload): Promise<ContentReport> {
    return requestJson<ContentReport>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async resolveReport(
    _actorId: string,
    payload: ReportResolutionPayload,
  ): Promise<ContentReport> {
    return requestJson<ContentReport>(
      `/api/admin/reports/${encodeURIComponent(payload.reportId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          status: payload.status,
          resolutionNote: payload.resolutionNote,
        }),
      },
    );
  }

  async listCuratedContent(includeDrafts = true): Promise<readonly CuratedContentItem[]> {
    return requestJson<readonly CuratedContentItem[]>(
      `/api/admin/content?includeDrafts=${includeDrafts ? '1' : '0'}`,
    );
  }

  async upsertCuratedContent(
    _actorId: string,
    payload: CuratedContentPayload,
  ): Promise<CuratedContentItem> {
    return requestJson<CuratedContentItem>('/api/admin/content', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async deleteCuratedContent(contentId: string): Promise<void> {
    await requestJson<{ deleted: boolean }>(
      `/api/admin/content/${encodeURIComponent(contentId)}`,
      { method: 'DELETE' },
    );
  }

  async listAuditLogs(limit = 50): Promise<readonly AuditLogEntry[]> {
    return requestJson<readonly AuditLogEntry[]>(`/api/admin/audit?limit=${limit}`);
  }
}
